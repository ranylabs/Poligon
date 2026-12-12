/* Keep legacy drift geometry records compatible with JSON/KML, but manage one scenario. */
function poligonDriftGroups(objects) {
 const groups=new Map();
 objects.forEach((item,index)=>{
  if(!item.driftGroupId)return;
  if(!groups.has(item.driftGroupId))groups.set(item.driftGroupId,{id:item.driftGroupId,members:[]});
  groups.get(item.driftGroupId).members.push({item,index});
 });
 for(const group of groups.values()){
  const representative=group.members.find(x=>x.item.driftRole==='datum')||group.members[0];
  group.item=representative.item;group.index=representative.index;
  group.name=group.item.driftName||'Drift '+poligonDriftHours(group.item.driftHours||0);
  group.points=group.members.flatMap(x=>x.item.points);
 }
 return groups;
}
function poligonObjectRows(objects) {
 const groups=poligonDriftGroups(objects),seen=new Set(),rows=[];
 objects.forEach((item,index)=>{
  if(!item.driftGroupId){rows.push({item,index});return}
  if(seen.has(item.driftGroupId))return;
  seen.add(item.driftGroupId);
  const group=groups.get(item.driftGroupId);
  rows.push({item:group.item,index:group.index,group});
 });
 return rows;
}
function normalizeDriftGroupState(objects) {
 for(const group of poligonDriftGroups(objects).values()){
  const active=group.members.some(x=>!x.item.archived);
  const visible=active&&group.members.some(x=>!x.item.archived&&x.item.visible!==false);
  const autoLoad=active&&group.members.some(x=>!x.item.archived&&x.item.autoLoad);
  for(const {item} of group.members){item.archived=!active;item.visible=visible;item.autoLoad=autoLoad}
 }
 return objects;
}
