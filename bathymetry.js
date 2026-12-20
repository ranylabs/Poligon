/* EMODnet DTM samples use signed elevation: negative below sea level. */
function poligonDepthSample(payload){
 const elevation=payload?.avg;
 if(typeof elevation!=='number'||!Number.isFinite(elevation)||Math.abs(elevation)>12000)
  throw new Error('No depth data is available at this location.');
 return {elevation,depth:elevation<0?-elevation:null,kind:elevation<0?'depth':elevation>0?'land':'shore',source:'EMODnet Bathymetry DTM'};
}
function createPoligonDepthClient({fetchImpl=globalThis.fetch,timeoutMs=12000,cacheLimit=200}={}){
 const cache=new Map(),pending=new Map();
 async function sample(latitude,longitude){
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)
   throw new Error('Invalid depth location.');
  const key=latitude.toFixed(6)+','+longitude.toFixed(6);
  if(cache.has(key))return cache.get(key);
  if(pending.has(key))return pending.get(key);
  const request=(async()=>{
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),timeoutMs);
   try{
    const query=new URLSearchParams({geom:'POINT('+longitude+' '+latitude+')'});
    const response=await fetchImpl('https://rest.emodnet-bathymetry.eu/depth_sample?'+query,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw new Error(response.status===429?'Depth service is busy. Please try again shortly.':'Depth service is temporarily unavailable.');
    const result=poligonDepthSample(await response.json());
    if(cache.size>=cacheLimit)cache.delete(cache.keys().next().value);
    cache.set(key,result);return result;
   }catch(error){
    if(error.name==='AbortError')throw new Error('Depth request timed out. Please retry.');
    if(error instanceof TypeError)throw new Error('Could not reach the depth service. Check your connection and retry.');
    throw error;
   }finally{clearTimeout(timer)}
  })();
  pending.set(key,request);
  try{return await request}finally{pending.delete(key)}
 }
 return {sample};
}
if(typeof module!=='undefined'&&module.exports)module.exports={poligonDepthSample,createPoligonDepthClient};
