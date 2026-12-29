/* Import the reported position through the regular Poligon project store. */
(function(){
  'use strict';
  let waiting=null;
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
  async function showPoint(value){
    if(typeof map==='undefined'||typeof save!=='function')return;
    if(value.msg&&!/^\d{1,12}$/.test(value.msg))return;
    const key=JSON.stringify([value.msg||'',value.source,value.lat,value.lon]);
    let point=objects.find(o=>o.jrccPointKey===key);
    const now=new Date().toISOString();
    if(!point){
      point={
        name:['COSPAS',value.msg&&'MSG '+value.msg,value.source].filter(Boolean).join(' · '),
        type:'Point',points:[[value.lat,value.lon]],color:'#37bcad',buffer:0,
        quickMarker:true,autoLoad:false,visible:true,archived:false,jrccImportVersion:2,
        createdAt:now,lastActivatedAt:now,jrccPointKey:key,
        jrccSource:value.source,jrccReported:value.reported||'',jrccError:value.error||''
      };
      objects.push(point);
    }else{
      point.visible=true;point.archived=false;point.lastActivatedAt=now;
    }
    const persisted=await save();
    draw();revealSavedWorkspace(false);
    map.setView(point.points[0],Math.max(9,map.getZoom()),{animate:false});
    notifyWorkspace(persisted?'נשמר באובייקטי המפה · '+point.name:'השמירה במכשיר נכשלה. אפשר לייצא את הפרויקט לקובץ JSON.');
  }
  addEventListener('hashchange',receive);receive();
})();
