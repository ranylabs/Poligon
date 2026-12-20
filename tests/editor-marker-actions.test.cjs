const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{childElementCount:1,focus(){},replaceChildren(){this.childElementCount=0}});return nodes.get(id)};
const ctx=vm.createContext({$,console,Number,objects:[],editing:-1,mode:'',selectedWorkspaceEntry:null,mapContextMarker:null,
 closeMeasureMenu(){},confirm:()=>ctx.approve,approve:true,save:async()=>true,draw:()=>{ctx.drawn=true},notifyWorkspace:message=>{ctx.message=message},
 resetEditor(){ctx.editing=-1},highlightWorkspaceEntry:(kind,entry)=>{ctx.highlighted=entry},zoom:points=>{ctx.focused=points},poligonDriftGroups:()=>new Map(),openToolPanel:id=>{ctx.panel=id},toggleMode:()=>{ctx.mode=''},addPoint(){},updatePlotChoices(){}});
vm.runInContext(extract('function isPointEditor(){','function getCoordinateEditorStatus(){')+extract('function startNewObject(){','function beginEditObject(')+extract('function selectSavedEntry(','function highlightWorkspaceEntry(')+extract('async function deleteMarkerFromContext(){','function weatherFromContext(){'),ctx);
(async()=>{
 const marker={name:'Marker A',type:'Point',points:[[32,34]],visible:true},route={name:'Route',type:'Route',points:[[32,34],[33,35]],visible:true};
 ctx.objects=[marker,route];ctx.editing=0;
 assert.ok(ctx.isPointEditor());ctx.addPoint();assert.equal($('points').childElementCount,1);
 let removed=false;ctx.removeCoordinateRow({parentElement:{remove(){removed=true}}});assert.equal(removed,false);
 // The explicit new-object action drops editor state, not the saved geometry.
 const original=JSON.stringify(marker);ctx.addPoint=()=>{$('points').childElementCount++};ctx.startNewObject();assert.equal(ctx.editing,-1);assert.equal(JSON.stringify(marker),original);assert.equal(ctx.objects.length,2);assert.equal(ctx.panel,'panel-points');
 ctx.selectSavedEntry('object',route);assert.equal(ctx.selectedWorkspaceEntry.entry,route);assert.equal(ctx.highlighted,route);assert.equal(ctx.focused,route.points);
 ctx.focused=null;route.visible=false;ctx.selectSavedEntry('object',route);assert.equal(ctx.focused,null);assert.match(ctx.message,/hidden on map/);
 ctx.mapContextMarker=route;await ctx.deleteMarkerFromContext();assert.equal(ctx.objects.length,2);
 ctx.mapContextMarker={...marker,driftGroupId:'calculation'};ctx.objects.push(ctx.mapContextMarker);await ctx.deleteMarkerFromContext();assert.equal(ctx.objects.length,3);
 ctx.mapContextMarker=marker;ctx.approve=false;await ctx.deleteMarkerFromContext();assert.equal(ctx.objects.length,3);
 ctx.approve=true;ctx.mapContextMarker=marker;ctx.editing=1;await ctx.deleteMarkerFromContext();assert.equal(ctx.objects.length,2);assert.equal(ctx.objects[0],route);assert.equal(ctx.editing,0);assert.equal(ctx.mapContextMarker,null);
 console.log('Editor/card/context checks passed: marker vertex lock, separate new-object state, saved geometry preservation, card selection/focus, hidden handling, marker-only deletion and cancel safety.');
})().catch(error=>{console.error(error);process.exitCode=1});
