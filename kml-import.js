/* Local KML geometry import. External links and resources are never fetched. */
function parsePoligonKML(raw, filename = 'Imported KML') {
  if (/<!DOCTYPE|<!ENTITY/i.test(raw)) throw Error('KML with document type or entity declarations is not supported.');
  const doc = new DOMParser().parseFromString(raw, 'application/xml');
  if (doc.getElementsByTagNameNS('*', 'parsererror').length || doc.documentElement.localName !== 'kml')
    throw Error('This is not a valid KML file.');
  const children = (node, name) => Array.from(node.children).filter(x => x.localName === name && (!x.namespaceURI || /\/kml\/2\.[012]$/.test(x.namespaceURI)));
  const child = (node, name) => children(node, name)[0];
  const text = (node, name) => child(node, name)?.textContent.trim() || '';
  const nodes = name => Array.from(doc.getElementsByTagNameNS('*', name));
  const styles = new Map(nodes('Style').filter(x => x.id || x.getAttribute('id')).map(x => [x.getAttribute('id'), x]));
  const maps = new Map(nodes('StyleMap').map(x => [x.getAttribute('id'), x]));
  function resolve(ref, seen = new Set()) {
    if (!ref.startsWith('#') || seen.has(ref)) return null;
    seen.add(ref);
    const id = ref.slice(1);
    if (styles.has(id)) return styles.get(id);
    const map = maps.get(id);
    const pair = map && children(map, 'Pair').find(x => text(x, 'key') === 'normal');
    return pair ? child(pair, 'Style') || resolve(text(pair, 'styleUrl'), seen) : null;
  }
  function color(style, type) {
    for (const name of type === 'Point' ? ['IconStyle'] : ['LineStyle', 'PolyStyle']) {
      const value = style && text(child(style, name) || style, 'color');
      if (/^[\da-f]{8}$/i.test(value)) return '#' + value.slice(6, 8) + value.slice(4, 6) + value.slice(2, 4);
    }
    return '#2da6e9';
  }
  let count = 0, skipped = 0;
  const imported = [], warnings = new Set();
  const now = new Date().toISOString();
  const placemarks = nodes('Placemark');
  if (placemarks.length > 1000) throw Error('KML limit: 1,000 placemarks per file.');
  function coordinates(node) {
    const value = text(node, 'coordinates');
    if (!value) throw Error('Missing coordinates');
    return value.split(/\s+/).map(tuple => {
      if (++count > 20000) throw Error('KML limit: 20,000 coordinates per file.');
      const parts = tuple.split(',');
      if (parts.length < 2 || parts.length > 3 || !parts[0].trim() || !parts[1].trim()) throw Error('Invalid coordinates');
      const lon = Number(parts[0]), lat = Number(parts[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw Error('Coordinates outside latitude / longitude limits');
      return [lat, lon];
    });
  }
  function geometry(node, parts) {
    if (node.localName === 'MultiGeometry') {
      for (const c of node.children) geometry(c, parts);
      return;
    }
    const type = {Point:'Point', LineString:'Route', Polygon:'Polygon'}[node.localName];
    if (!type) { skipped++; warnings.add('Unsupported geometry or overlays were skipped.'); return; }
    if (type === 'Polygon' && children(node, 'innerBoundaryIs').length) {
      skipped++; warnings.add('Polygons with inner holes were skipped; this editor supports outer boundaries only.'); return;
    }
    try {
      const ring = type === 'Polygon' ? child(child(node, 'outerBoundaryIs') || node, 'LinearRing') : node;
      if (!ring) throw Error('Missing polygon boundary');
      const points = coordinates(ring);
      if (type === 'Polygon' && points.length > 1 && points[0][0] === points.at(-1)[0] && points[0][1] === points.at(-1)[1]) points.pop();
      if (type === 'Point' && points.length !== 1 || type === 'Route' && points.length < 2 || type === 'Polygon' && points.length < 3) throw Error('Not enough coordinates');
      parts.push({type, points});
    } catch (error) {
      if (error.message.startsWith('KML limit:')) throw error;
      skipped++; warnings.add('Invalid geometry was skipped: ' + error.message + '.');
    }
  }
  for (const placemark of placemarks) {
    const parts = [];
    for (const node of placemark.children) {
      if (['Point','LineString','Polygon','MultiGeometry','Track','MultiTrack','Model'].includes(node.localName)) geometry(node, parts);
    }
    const style = child(placemark, 'Style') || resolve(text(placemark, 'styleUrl'));
    const name = text(placemark, 'name') || filename.replace(/\.kml$/i, '') || 'Imported object';
    parts.forEach((part, i) => imported.push({...part, name:name + (parts.length > 1 ? ' · ' + (i + 1) : ''),
      color:color(style, part.type), buffer:0, visible:true, archived:false, autoLoad:false,
      createdAt:now, lastActivatedAt:now, sourceFile:filename}));
    if (imported.length > 1000) throw Error('KML limit: 1,000 objects per file.');
  }
  if (nodes('NetworkLink').length || nodes('GroundOverlay').length || nodes('ScreenOverlay').length)
    warnings.add('Network links and image overlays were skipped.');
  if (!imported.length) throw Error('No supported valid points, routes or polygons were found. ' + Array.from(warnings).join(' '));
  return {objects:imported, skipped, warnings:Array.from(warnings)};
}
