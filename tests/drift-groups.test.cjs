const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ctx=vm.createContext({console,Date,JSON,Map,Set,Math,Number,objects:[],measures:[],editing:-1,
 save:async()=>true,draw(){},syncSavedDriftOverlay(){},zoom(){},revealSavedWorkspace(){},notifyWorkspace(){},resetEditor(){ctx.editing=-1},
 confirm:()=>ctx.approve,approve:true,prompt:()=>ctx.newName,newName:'Search Alpha'});
for(const file of ['map-export.js','drift-groups.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
vm.runInContext(extract('async function changeDriftGroup(','function createDriftGroupCard(')+extract('function isArchived(','/* Archive newest-first')+extract('function normalizeProjectObjects(','function normalizeProjectMeasures('),ctx);
const make=id=>ctx.createDriftScenarioItems({start:[32,34],currentEnd:[32.01,34.02],datum:[32.03,34.04],hours:4,windagePercent:2},id,'2026-12-12T08:00');
(async()=>{
 ctx.objects=[{name:'Unrelated',type:'Point',points:[[31,33]],visible:true},...make('a'),...make('b')];
 assert.equal(ctx.poligonObjectRows(ctx.objects).length,3);assert.equal(ctx.itemCounts().currentObjects,3);
 const group=ctx.poligonDriftGroups(ctx.objects).get('a');assert.equal(group.item.driftRole,'datum');assert.equal(group.members.length,5);
 await ctx.changeDriftGroup('a','visibility',false);assert.ok(ctx.objects.filter(o=>o.driftGroupId==='a').every(o=>!o.visible));assert.ok(ctx.objects.filter(o=>o.driftGroupId==='b').every(o=>o.visible));
 await ctx.changeDriftGroup('a','pin',true);assert.ok(ctx.objects.filter(o=>o.driftGroupId==='a').every(o=>o.visible&&o.autoLoad));
 await ctx.changeDriftGroup('a','rename');assert.ok(ctx.objects.filter(o=>o.driftGroupId==='a').every(o=>o.driftName==='Search Alpha'));
 await ctx.changeDriftGroup('a','archive');assert.equal(ctx.itemCounts().historyObjects,1);assert.ok(ctx.objects.filter(o=>o.driftGroupId==='a').every(o=>o.archived&&!o.autoLoad&&!o.visible));
 await ctx.changeDriftGroup('a','restore',true);assert.ok(ctx.objects.filter(o=>o.driftGroupId==='a').every(o=>!o.archived&&o.autoLoad&&o.visible));
 ctx.approve=false;await ctx.changeDriftGroup('a','delete');assert.equal(ctx.objects.length,11);
 ctx.approve=true;ctx.editing=ctx.objects.findIndex(o=>o.driftGroupId==='b');await ctx.changeDriftGroup('a','delete');assert.equal(ctx.objects.length,6);assert.equal(ctx.objects[ctx.editing].driftGroupId,'b');assert.equal(ctx.objects[0].name,'Unrelated');
 const legacy=make('legacy');legacy[0].autoLoad=true;legacy[1].archived=true;legacy[1].visible=false;
 const normalized=ctx.normalizeProjectObjects(JSON.parse(JSON.stringify(legacy)));assert.ok(normalized.every(o=>!o.archived&&o.visible&&o.autoLoad));assert.equal(ctx.poligonObjectRows(normalized).length,1);
 normalized.forEach(o=>{o.archived=true;o.autoLoad=false;o.visible=false});ctx.normalizeDriftGroupState(normalized);assert.ok(normalized.every(o=>o.archived&&!o.visible&&!o.autoLoad));
 ctx.kmlExportSnapshot=ctx.poligonKmlEntries([...make('a'),...make('b'),{name:'Pin',type:'Point',points:[[31,33]],visible:true}],[]);
 ctx.$=()=>({querySelectorAll:selector=>selector.includes('export-group')?[{dataset:{exportGroup:'a'}}]:[{dataset:{exportId:'object-10'}}]});
 vm.runInContext(extract('function selectedKmlEntries(){','function updateKmlSelection(){'),ctx);
 const selected=ctx.selectedKmlEntries();assert.equal(selected.length,6);assert.equal(selected.filter(o=>o.driftGroupId==='a').length,5);assert.ok(!selected.some(o=>o.driftGroupId==='b'));
 console.log('Drift group checks passed: one row/count per calculation, group actions, cancellation, unrelated-record preservation, legacy JSON grouping and whole-scenario KML selection.');
})().catch(error=>{console.error(error);process.exitCode=1});
