/* Pixel hit testing uses the visible pin body, not only its coordinate anchor. */
function poligonSnapCandidate(candidates, mouse) {
 let best=null,bestScore=Infinity;
 for(const candidate of candidates){
  const dx=mouse.x-candidate.x,dy=mouse.y-candidate.y;
  const pointDistance=Math.hypot(dx,dy);
  let gap,centerDistance;
  if(candidate.pin){
   gap=Math.hypot(Math.max(0,Math.abs(dx)-16),Math.max(0,-38-dy,dy-2));
   centerDistance=Math.hypot(dx,dy+18);
  }else{
   gap=Math.max(0,pointDistance-(candidate.marker?8:5));centerDistance=pointDistance;
  }
  const tolerance=candidate.marker?14:9;
  const score=gap+centerDistance*.001;
  if(gap<=tolerance&&score<bestScore){best=candidate;bestScore=score}
 }
 return best;
}
function poligonRulerSteps(distanceNM) {
 if(!Number.isFinite(distanceNM)||distanceNM<=0)return [];
 const target=distanceNM/4,power=10**Math.floor(Math.log10(target));
 const step=[1,2,5,10].map(x=>x*power).find(x=>x>=target);
 const steps=[];
 for(let i=1;i*step<distanceNM*.98&&i<=8;i++)steps.push(Number((i*step).toPrecision(10)));
 return steps;
}
function poligonRangeRings(metersPerPixel, viewportWidth, viewportHeight) {
 if(!Number.isFinite(metersPerPixel)||metersPerPixel<=0)return [];
 const radiusPixels=Math.min(270,Math.max(135,Math.min(viewportWidth,viewportHeight)*.28));
 const targetStep=radiusPixels*metersPerPixel/(3*1852);
 const power=10**Math.floor(Math.log10(targetStep));
 const choices=targetStep<1?[1,2,2.5,5,10]:[1,2,5,10];
 const step=choices.map(x=>x*power).reduce((best,x)=>Math.abs(Math.log(x/targetStep))<Math.abs(Math.log(best/targetStep))?x:best);
 return [1,2,3].map(n=>Number((n*step).toPrecision(10)));
}
