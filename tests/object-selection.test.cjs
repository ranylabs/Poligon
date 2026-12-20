const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const section={open:false},card={classList:{toggle:(name,on)=>{card.selected=on}},setAttribute(){},removeAttribute(){},closest:()=>section};
const controls={hidden:true},list={querySelector:()=>card};
const nodes={controls,objectList:list,measureList:list,workspace:{querySelectorAll:()=>[card]}};
const item={name:'Before any measurement'},ctx=vm.createContext({$:id=>nodes[id],activeTool:'panel-paste',objects:[item],measures:[],requestAnimationFrame:fn=>fn(),scrollWorkspaceTo:el=>{ctx.scrolled=el},
 applyWorkspaceSelection(){},openToolPanel:id=>{ctx.opened=id;ctx.activeTool=id;controls.hidden=false},poligonDriftGroups:()=>new Map([['drift',{item}]])});
vm.runInContext(extract('function highlightWorkspaceEntry(','function notifyWorkspace('),ctx);
ctx.highlightWorkspaceEntry('object',item);assert.equal(ctx.opened,'workspace');assert.ok(card.selected&&section.open);assert.equal(ctx.scrolled,card);
ctx.activeTool='workspace';controls.hidden=false;ctx.opened=null;ctx.highlightWorkspaceEntry('object',item);assert.equal(ctx.opened,null);assert.ok(card.selected);
ctx.highlightWorkspaceEntry('object',{driftGroupId:'drift'});assert.equal(ctx.selectedWorkspaceEntry.entry,item);
ctx.objects=[];ctx.measures=[item];ctx.highlightWorkspaceEntry('measurement',item);assert.ok(card.selected);
nodes.workspace.classList={toggle(){}};nodes.workspace.querySelectorAll=()=>[section];nodes['panel-paste']={classList:{toggle(){}}};nodes.workspace.hidden=false;nodes.workspaceQuickActions={};nodes.toolPanelTitle={};ctx.TOOL_PANELS=[['workspace','Map objects'],['panel-paste','Paste Coordinates']];ctx.document={querySelectorAll:()=>[]};ctx.setMenuOpen=()=>{};ctx.toggleMode=value=>{ctx.mode=value};
vm.runInContext(extract('function openToolPanel(','function closeToolPanel('),ctx);
section.open=false;ctx.mode='add';ctx.openToolPanel('workspace');assert.ok(section.open);assert.equal(ctx.mode,'');
ctx.mode='weather';ctx.openToolPanel('workspace');assert.equal(ctx.mode,'');
console.log('Object selection checks passed: selection opens Map objects before any measurement, expands and highlights the target, resolves drift cards, and supports saved measurements.');
