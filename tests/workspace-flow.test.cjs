const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function extract(a,b){return html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));}
function element(){return {hidden:false,disabled:false,title:'',textContent:'',value:'',classList:{add(){},remove(){},toggle(){}},scrollIntoView(){}}}
const elements=new Map();const $=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id)};
const ctx=vm.createContext({$,console,Date,Error,Math,Number,Boolean,document:{querySelectorAll:()=>[]},objects:[],editing:-1,plottingInProgress:false,
 getCoordinateEditorStatus:()=>ctx.editorStatus,editorStatus:{valid:3,invalid:0},
 showPolygonIntegrity(){},points:()=>ctx.coordinates,coordinates:[[32,34],[32,35],[33,35]],
 polygonGeometryDiagnostic:()=>({kind:ctx.invalidPolygon?'crossed':'valid'}),
 save:async()=>ctx.persisted,persisted:true,draw(){},zoom(){},resetEditor(){ctx.editing=-1;ctx.resets++},resets:0,
 notifyWorkspace(){},revealSavedWorkspace(){},alert:message=>ctx.alerts.push(message),alerts:[]});
vm.runInContext(extract('function updatePlotChoices(){','function saveSingleGeometry(){')+
 extract('async function plot(requestedType){','function geo(o)'),ctx);
(async()=>{
 ctx.objects=[{type:'Route',points:ctx.coordinates}];ctx.editing=0;ctx.updatePlotChoices();
 assert.equal($('plotPolygonButton').disabled,true);assert.equal($('plotRouteButton').disabled,false);
 await ctx.plot('Polygon');assert.match(ctx.alerts.pop(),/geometry type/);assert.equal(ctx.objects[0].type,'Route');
 ctx.editorStatus={valid:2,invalid:0};ctx.updatePlotChoices();assert.equal($('singlePlotButton').disabled,false);
 ctx.objects[0].type='Polygon';ctx.updatePlotChoices();assert.equal($('singlePlotButton').disabled,true);
 ctx.editorStatus={valid:3,invalid:0};ctx.updatePlotChoices();assert.equal($('plotRouteButton').disabled,true);assert.equal($('plotPolygonButton').disabled,false);
 ctx.editing=-1;ctx.updatePlotChoices();assert.equal($('plotRouteButton').disabled,false);assert.equal($('plotPolygonButton').disabled,false);
 $('paste').value='draft input';$('detected').textContent='3 detected';$('name').value='New polygon';$('color').value='#abcdef';$('buffer').value='0';
 await ctx.plot('Polygon');assert.equal($('paste').value,'');assert.equal($('detected').textContent,'');assert.equal(ctx.resets,1);
 $('paste').value='bad polygon';ctx.invalidPolygon=true;await ctx.plot('Polygon');assert.equal($('paste').value,'bad polygon');assert.equal(ctx.resets,1);
 ctx.invalidPolygon=false;ctx.persisted=false;$('paste').value='recovery input';await ctx.plot('Route');assert.equal($('paste').value,'recovery input');assert.equal(ctx.resets,1);
 assert.match(html,/#controls #objectList,#controls #measureList,#controls \.history-items\{\s*max-height:none;overflow:visible/);
 assert.match(html,/highlightWorkspaceEntry\('measurement',measures.at\(-1\)\)/);
 const inline=html.match(/<script>([\s\S]*?)<\/script>/g)||[];
 for(const script of inline)new vm.Script(script.replace(/^<script>|<\/script>$/g,''));
 console.log('Workspace flow checks passed: fixed edit types, paste clearing only after verified save, failed-save recovery, single-scroll list styles and inline script syntax.');
})().catch(e=>{console.error(e);process.exitCode=1});

