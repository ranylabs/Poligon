/* Read-only JRCC point handoff. Does not write project objects or storage. */
(function(){
  'use strict';
  let layer=null,control=null,waiting=null;
  function receive(){
    const params=new URLSearchParams(location.hash.slice(1)),raw=params.get('jrcc-point');
    if(!raw)return;
    if(waiting){waiting.disconnect();waiting=null;}
    // Coordinates are passed in the fragment, not an HTTP query. Remove the fragment after reading.
    history.replaceState(null,'',location.pathname+location.search);
    let value;
    try{
      if(raw.length>1600)throw new Error('too long');value=JSON.parse(raw);
      if(value.v!==1||typeof value.lat!=='number'||typeof value.lon!=='number'||!Number.isFinite(value.lat)||!Number.isFinite(value.lon)||Math.abs(value.lat)>90||Math.abs(value.lon)>180)throw new Error('invalid coordinates');
      if(typeof value.source!=='string'||!['MCC REFERENCE','DOA','DOPPLER A','DOPPLER B','GNSS','GNSS POSITION','ENCODED POSITION','ENCODED GNSS POSITION'].includes(value.source))throw new Error('unsupported source');
      for(const name of ['reported','error','msg'])if(value[name]!==undefined&&(typeof value[name]!=='string'||value[name].length>140))throw new Error('invalid metadata');
    }catch(error){console.warn('JRCC point was not imported: invalid handoff.');return;}
    const app=document.getElementById('app');
    if(app?.inert){waiting=new MutationObserver(()=>{if(!app.inert){waiting.disconnect();waiting=null;showPoint(value);}});waiting.observe(app,{attributes:true,attributeFilter:['inert']});return;}
    showPoint(value);
  }
  function showPoint(value){
    if(typeof map==='undefined'||typeof L==='undefined'||!map.addLayer)return;
    if(layer)layer.remove();if(control)control.remove();
    layer=L.layerGroup().addTo(map);
    const popup=document.createElement('div');popup.style.cssText='font:15px/1.65 Arial,sans-serif;width:270px;max-width:calc(100vw - 100px);color:#133346;white-space:pre-wrap;overflow-wrap:anywhere';
    const heading=document.createElement('strong');heading.textContent='COSPAS-SARSAT · '+value.source;
    const position=document.createElement('div');position.textContent=value.lat.toFixed(6)+', '+value.lon.toFixed(6);
    const description=document.createElement('div');description.textContent=(value.reported||'')+'\nReported estimated error: '+(value.error||'not provided')+(value.msg?'\nMSG '+value.msg:'');
    const note=document.createElement('div');note.textContent='Reported position only · no preferred source or search area inferred.';
    popup.append(heading,position,description,note);
    const marker=L.circleMarker([value.lat,value.lon],{radius:9,color:'#f1c377',weight:3,fillColor:'#1b827f',fillOpacity:.9}).addTo(layer).bindPopup(popup,{minWidth:260,maxWidth:340,className:'jrcc-point-popup'});
    control=L.control({position:'topright'});
    control.onAdd=function(){
      const box=L.DomUtil.create('div','jrcc-point-notice');box.style.cssText='background:#102b39;color:#e6f6f4;border:1px solid #8bcbbd;border-radius:12px;padding:12px 15px;max-width:310px;font:15px/1.6 Arial,sans-serif;box-shadow:0 4px 15px #0005';
      const title=document.createElement('strong');title.textContent='JRCC · '+value.source;
      const text=document.createElement('div');text.textContent='נקודה מדווחת מהודעת COSPAS. שכבת צפייה זמנית; הפרויקט לא השתנה.';text.dir='rtl';
      const button=document.createElement('button');button.type='button';button.textContent='סגירת הנקודה';button.style.cssText='margin-top:8px;padding:6px 12px;border:1px solid #a4c9c3;background:#204e55;color:white;border-radius:7px;cursor:pointer;font:15px Arial';
      button.addEventListener('click',()=>{layer.remove();control.remove();layer=null;control=null;});box.append(title,text,button);L.DomEvent.disableClickPropagation(box);L.DomEvent.disableScrollPropagation(box);return box;
    };
    control.addTo(map);map.setView([value.lat,value.lon],Math.max(9,map.getZoom()),{animate:false});marker.openPopup();
  }
  addEventListener('hashchange',receive);receive();
})();