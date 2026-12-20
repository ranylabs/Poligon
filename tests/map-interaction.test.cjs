const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{style:{},textContent:'',offsetWidth:200,offsetHeight:200});return nodes.get(id)};
const ctx=vm.createContext({console,Math,Number,$,objects:[],measures:[],measurementEdit:null,mode:'',draft:[],contextSnapHalo:null,
 mapContextLatLng:null,mapContextSnapped:false,driftOverlay:null,
 map:{getContainer:()=>({getBoundingClientRect:()=>({left:10,top:20,width:1000,height:800})}),latLngToContainerPoint:p=>({x:p[1],y:p[0]}),mouseEventToLatLng:e=>({lat:e.clientY-20,lng:e.clientX-10}),removeLayer(){}},
 L:{latLng:(lat,lng)=>({lat,lng}),circleMarker:()=>({addTo(){return this}})},ddm:(x,t)=>t+':'+x,
 clean:s=>s,closeMeasureMenu(){},openCompactWeatherAt:p=>{ctx.weatherTarget=p}});
vm.runInContext(fs.readFileSync(path.join(root,'map-interaction.js'),'utf8'),ctx);
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
vm.runInContext(extract('function visibleSnapTargetAtScreen(','function measureFromContext(')+extract('function weatherFromContext(){','async function copyContextCoordinates('),ctx);
const marker={name:'Pin Alpha',type:'Point',points:[[100,100]],visible:true};ctx.objects=[marker];
for(const [x,y] of [[100,63],[127,82],[100,114]]){
 const snap=ctx.visibleSnapTargetAtScreen(x+10,y+20);assert.equal(snap.name,'Pin Alpha');assert.deepEqual(Array.from(snap.point),[100,100]);
}
assert.equal(ctx.visibleSnapTargetAtScreen(110,50),null);
ctx.showMeasureMenu({clientX:137,clientY:102});assert.equal(ctx.mapContextLatLng.lat,100);assert.equal(ctx.mapContextLatLng.lng,100);assert.match($('mapMenuCoordinates').textContent,/LOCKED TO Pin Alpha/);
ctx.weatherFromContext();assert.equal(ctx.weatherTarget.lat,100);assert.equal(ctx.weatherTarget.lng,100);
ctx.showMeasureMenu({clientX:410,clientY:420});assert.equal(ctx.mapContextSnapped,false);assert.match($('mapMenuCoordinates').textContent,/Free position/);assert.equal(ctx.mapContextLatLng.lng,400);
marker.visible=false;assert.equal(ctx.visibleSnapTargetAtScreen(110,83),null);marker.visible=true;marker.archived=true;assert.equal(ctx.visibleSnapTargetAtScreen(110,83),null);
marker.archived=false;ctx.objects.push({name:'Pin Beta',type:'Point',points:[[100,125]],visible:true});assert.equal(ctx.visibleSnapTargetAtScreen(136,102).name,'Pin Beta');
ctx.objects=[];ctx.measures=[{name:'Distance',points:[[100,100],[200,200]],visible:true}];assert.ok(ctx.visibleSnapTargetAtScreen(120,120));ctx.measurementEdit={index:0,points:[[300,300],[400,400]]};assert.equal(ctx.visibleSnapTargetAtScreen(110,120),null);assert.match(ctx.visibleSnapTargetAtScreen(310,320).name,/Measurement edit/);
for(const value of [0,-1,NaN,Infinity])assert.equal(ctx.poligonRulerSteps(value).length,0);
for(const value of [.001,.4,1,7,100]){const steps=ctx.poligonRulerSteps(value);assert.ok(steps.length>0&&steps.length<=8);assert.ok(steps.every((x,i)=>x>0&&x<value&&(!i||x>steps[i-1])))}
const near=ctx.poligonRangeRings(140,1300,850),far=ctx.poligonRangeRings(560,1300,850);assert.deepEqual(Array.from(near),[5,10,15]);assert.deepEqual(Array.from(far),[20,40,60]);assert.ok(far[0]>near[0]);assert.equal(near[1],near[0]*2);assert.equal(near[2],near[0]*3);assert.equal(ctx.poligonRangeRings(0,1300,850).length,0);
ctx.mode='measure';ctx.draft=[[0,0],[0,1]];ctx.dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);ctx.total=p=>p.slice(1).reduce((n,x,i)=>n+ctx.dist(p[i],x),0);ctx.trueBearing=()=>90;ctx.bearingFormat=()=> '090.0°T (E)';ctx.driftDestination=(a,b,d)=>[a[0],a[1]+d];ctx.clearMeasurePresentation=()=>{ctx.cleared=true};ctx.L.layerGroup=()=>({addTo(){return this}});ctx.addRulerGraphics=()=>{};ctx.labels=[];ctx.addMeasurementLabel=(layer,position,content)=>{ctx.labels.push({position,content})};
vm.runInContext(extract('function measurementLabelHTML(','function addMeasurementLabel(')+extract('function updateMeasureDisplay(cursor){',"map.on('zoomend moveend'"),ctx);
ctx.updateMeasureDisplay([0,3]);assert.equal(ctx.labels.length,3);assert.match(ctx.labels[0].content,/1.00/);assert.match(ctx.labels[1].content,/2.00/);assert.match(ctx.labels[2].content,/Preview total.*3.00 NM/);assert.match(ctx.labels[1].content,/090.0°T/);assert.deepEqual(Array.from(ctx.labels[2].position),[0,3]);assert.equal($('measureHud').style.display,'none');
ctx.mode='';ctx.cleared=false;ctx.updateMeasureDisplay();assert.ok(ctx.cleared);
console.log('Map interaction checks passed: pin-body/halo snapping, nearest target, hidden/archived exclusion, edited waypoints, exact weather location, ruler steps, on-line leg/bearing/total and cleanup.');
