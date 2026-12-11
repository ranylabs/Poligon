/* Pure geometry helpers shared by saved drift scenarios and selective KML export. */
function poligonDriftHours(hours) { return Number(hours).toString() + 'HRS'; }

function createDriftScenarioItems(plan, scenarioId, forecastTime, now = new Date().toISOString()) {
  const duration = poligonDriftHours(plan.hours);
  const description = 'Illustrative drift estimate. Not an operational SAR datum. ' +
    'Duration: ' + plan.hours + ' hours. Forecast: ' + (forecastTime || 'not specified') +
    ' UTC. Wind effect: ' + plan.windagePercent + '% of wind speed; wind/current held constant.';
  const base = {buffer:0, visible:true, archived:false, autoLoad:false,
    createdAt:now, lastActivatedAt:now, driftGroupId:scenarioId,
    driftHours:plan.hours, driftForecastTime:forecastTime || '', description};
  const specs = [
    ['incident','INCIDENT START','Point',[plan.start],'#dcefff'],
    ['datum','DATUM '+duration,'Point',[plan.datum],'#63edb4'],
    ['current','CURRENT '+duration,'Route',[plan.start,plan.currentEnd],'#48bfe7'],
    ['leeway','LEEWAY '+duration,'Route',[plan.currentEnd,plan.datum],'#ffbd5d'],
    ['total','TOTAL DRIFT '+duration,'Route',[plan.start,plan.datum],'#63edb4']
  ];
  return specs.map(([driftRole,name,type,points,color])=>({...base, driftRole,name,type,color,
    points:points.map(p=>[p[0],p[1]])}));
}

function poligonKmlEntries(objects, measures) {
  const entries = objects.flatMap((o,i)=>o.archived||o.visible===false?[]:[({...o, exportId:'object-'+i, kind:'object',
    points:o.points.map(p=>[p[0],p[1]]), selected:true})]);
  measures.forEach((m,i)=>{if(m.archived||m.visible===false)return;entries.push({...m, exportId:'measurement-'+i, kind:'measurement',
    type:'Route',name:m.name||'Measurement '+(i+1),color:'#ffc04a',
    points:m.points.map(p=>[p[0],p[1]]),selected:true});});
  return entries;
}

function buildPoligonKML(entries) {
  if (!entries.length) throw new Error('Select at least one item to export.');
  const xml = value => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')
    .replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const color = (value, alpha='ff') => {
    const rgb = /^#[0-9a-f]{6}$/i.test(value||'') ? value.slice(1) : '2da6e9';
    return alpha+rgb.slice(4,6)+rgb.slice(2,4)+rgb.slice(0,2);
  };
  const folders = new Map();
  for (const item of entries) {
    const minimum=item.type==='Point'?1:item.type==='Polygon'?3:2;
    if(!Array.isArray(item.points)||item.points.length<minimum||
      item.points.some(p=>!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>90||Math.abs(p[1])>180))
      throw new Error('Invalid coordinates in '+item.name);
    let points=item.points.map(p=>p[1]+','+p[0]+',0');
    let geometry;
    if(item.type==='Point')geometry='<Point><coordinates>'+points[0]+'</coordinates></Point>';
    else if(item.type==='Polygon'){
      if(points[points.length-1]!==points[0])points.push(points[0]);
      geometry='<Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>'+points.join(' ')+'</coordinates></LinearRing></outerBoundaryIs></Polygon>';
    }else geometry='<LineString><tessellate>1</tessellate><coordinates>'+points.join(' ')+'</coordinates></LineString>';
    const style='<Style><IconStyle><color>'+color(item.color)+'</color><scale>1.1</scale></IconStyle>'+
      '<LabelStyle><scale>0.9</scale></LabelStyle><LineStyle><color>'+color(item.color)+'</color><width>3</width></LineStyle>'+
      '<PolyStyle><color>'+color(item.color,'40')+'</color></PolyStyle></Style>';
    const metadata=item.driftGroupId ? '<ExtendedData>'+[
      ['drift_scenario',item.driftGroupId],['drift_role',item.driftRole],
      ['duration_hours',item.driftHours],['forecast_utc',item.driftForecastTime]
    ].map(([name,value])=>'<Data name="'+name+'"><value>'+xml(value)+'</value></Data>').join('')+'</ExtendedData>' : '';
    const placemark='<Placemark><name>'+xml(item.name)+'</name><description>'+xml(item.description||'')+
      '</description>'+style+metadata+geometry+'</Placemark>';
    const folderKey=item.driftGroupId?'drift:'+item.driftGroupId:item.kind==='measurement'?'measurements':'objects';
    if(!folders.has(folderKey))folders.set(folderKey,{name:item.driftGroupId?
      'Drift '+poligonDriftHours(item.driftHours)+(item.driftForecastTime?' · '+item.driftForecastTime+' UTC':''):
      item.kind==='measurement'?'Measurements':'Map objects',items:[]});
    folders.get(folderKey).items.push(placemark);
  }
  return '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Poligon export</name>'+
    [...folders.values()].map(folder=>'<Folder><name>'+xml(folder.name)+'</name>'+folder.items.join('')+'</Folder>').join('')+
    '</Document></kml>';
}
