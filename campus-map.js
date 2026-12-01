import * as myongji from './campus-data.js';
import * as gwanak from './snu-data.js';
import * as erica from './erica-data.js';
import { ericaLandscape } from './erica-landscape.js';
import { snuLandscape } from './snu-landscape.js';
import { campusId as activeCampusId } from './active-campus.js';
// Footprints in the annotated campus plan. Each tuple contains width, depth,
// roof height, angle and a building outline (metres are not survey heights).
const architecture = {
 Y9:[120,66,39,-.45,'hall'],Y2:[139,52,44,-.53,'arts'],Y3:[102,62,45,1.04,'library'],
 Y:[84,49,32,-.50,'T'],Y5:[88,51,36,-.51,'L'],Y8:[106,38,31,1.02,'wing'],
 Y22:[80,64,40,-.35,'chapel'],Y1:[77,36,28,-.53,'L'],Y21:[67,37,27,-.53,'wing'],
 Y23:[68,45,49,-.48,'bar'],Y16:[61,36,26,-.51,'bar'],Y17:[70,35,30,-.47,'L'],
 Y6:[75,36,36,-.46,'bar'],Y7:[77,57,25,-.55,'gym'],Y18:[76,36,21,-.45,'L'],
 Y12:[123,40,28,-.69,'U'],Y20:[53,32,27,-.61,'bar'],Y13:[73,41,32,-.57,'L'],Y19:[68,46,25,.21,'bar'],
 Y24:[57,33,20,-.55,'bar'],Y30:[47,33,27,-.3,'bar'],Y31:[54,35,33,.15,'L'],
 Y32:[96,23,32,-.1,'bar'],Y33:[57,27,46,.12,'bar'],Y34:[61,30,46,-.26,'bar']
};
const shapes={
 hall:[[-.5,-.34],[-.31,-.34],[-.31,-.5],[.33,-.5],[.33,-.35],[.5,-.35],[.5,.12],[.26,.12],[.26,.5],[-.22,.5],[-.22,.15],[-.5,.15]],
 arts:[[-.5,-.48],[-.13,-.48],[-.13,-.21],[.18,-.21],[.18,-.48],[.50,-.48],[.50,.44],[.36,.50],[-.39,.50],[-.50,.31]],
 library:[[-.48,-.48],[-.10,-.48],[-.1,-.25],[.42,-.25],[.50,-.13],[.50,.42],[.34,.50],[.14,.50],[.14,.32],[-.50,.32]],
 wing:[[-.50,-.42],[-.37,-.42],[-.37,-.50],[.37,-.50],[.37,-.40],[.50,-.40],[.50,.42],[.30,.42],[.30,.50],[-.50,.50]],
 bar:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],
 L:[[-.5,-.5],[.5,-.5],[.5,-.05],[-.08,-.05],[-.08,.5],[-.5,.5]],
 T:[[-.5,-.5],[.5,-.5],[.5,-.02],[.18,-.02],[.18,.5],[-.14,.5],[-.14,-.02],[-.5,-.02]],
 U:[[-.5,-.5],[.5,-.5],[.5,.5],[.21,.5],[.21,-.02],[-.22,-.02],[-.22,.5],[-.5,.5]],
 chapel:[[-.44,-.33],[-.12,-.5],[.28,-.42],[.48,-.23],[.48,.5],[-.44,.5]],
 gym:[[-.5,-.32],[-.34,-.5],[.34,-.5],[.5,-.32],[.5,.32],[.34,.5],[-.34,.5],[-.5,.32]]
};
const hash=n=>{const x=Math.sin(n*1245.37+9.77)*42567.9;return x-Math.floor(x)};
const footprint=(b)=>{const [w,d,h,a,type]=architecture[b.id]||[55,34,28,-.47,'bar'];return {b,h,w,d,type,at:(x,y)=>[b.x+x*Math.cos(a)-y*Math.sin(a),b.y+x*Math.sin(a)+y*Math.cos(a)],poly:shapes[type].map(([x,y])=>[b.x+x*w*Math.cos(a)-y*d*Math.sin(a),b.y+x*w*Math.sin(a)+y*d*Math.cos(a)])}};
const validCoordinate = point => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]);
const mappedRoofs = {
  '강의동':['#7486af','#495c85'], '연구동':['#778d9e','#4c637e'], '도서관':['#8796ba','#505d8b'],
  '생활관':['#a39e8d','#736e65'], '체육시설':['#6b8f92','#40626e'], '문화시설':['#a3939d','#706577']
};

function mappedModel(b) {
  // Building outlines use the same plan coordinates as the walking network.
  let poly = (b.footprint || []).filter(validCoordinate);
  if (poly.length > 3 && poly[0][0] === poly.at(-1)[0] && poly[0][1] === poly.at(-1)[1]) poly = poly.slice(0,-1);
  const isMarker = poly.length < 3;
  if (isMarker) {
    const radius = 5;
    poly = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y]) => [b.x+x*radius,b.y+y*radius]);
  }
  const winding = poly.reduce((sum,[x,y],i) => {
    const [nx,ny] = poly[(i+1)%poly.length];
    return sum + x*ny - nx*y;
  },0);
  if (winding < 0) poly.reverse();
  const xs = poly.map(point=>point[0]), ys = poly.map(point=>point[1]);
  const w = Math.max(...xs)-Math.min(...xs), d = Math.max(...ys)-Math.min(...ys);
  return { b, poly, w, d, h:isMarker ? 0 : b.height || 9, type:'mapped', isMarker, at:(x,y)=>[b.x+x,b.y+y] };
}

export function createCampusMap(canvas,{campusId=activeCampusId,selected=null,onSelect=()=>{}}={}){
 const mappedScene = {
   'snu-gwanak': {buildings:gwanak.snuBuildings, roads:gwanak.snuRoads, walkways:gwanak.snuWalkways, transitStops:gwanak.snuTransitStops,
     landscape:snuLandscape, center:'62', labels:['60','62','62-1','63','73','16','151','58','200','301','302','71','109'], labelSuffix:'동 '},
   'hy-erica': {buildings:erica.ericaBuildings, roads:erica.ericaRoads, walkways:erica.ericaWalkways, transitStops:erica.ericaTransitStops,
     landscape:ericaLandscape, center:'401', labels:['101','103','401','209','301','306','402','201','206','205','503','317'], labelSuffix:' '}
 }[campusId];
 const {buildings, roads, walkways, transitStops} = mappedScene || myongji;
 const maxZoom=mappedScene?8:3.3;
 const places=Object.fromEntries([...buildings,...transitStops].map(p=>[p.id,p]));
 const models=buildings.map(mappedScene?mappedModel:footprint);
 const landmarks=new Set(mappedScene?.labels);
 const labelOrder=mappedScene ? buildings.slice().sort((a,b)=>Number(landmarks.has(b.id))-Number(landmarks.has(a.id))) : buildings;
 const modelById=Object.fromEntries(models.map(model=>[model.b.id,model]));
 const placeCoordinate=id=>{
   const place=places[id];
   return place?.x!=null?[place.x,place.y]:place?.entry;
 };
 if(selected===null)selected=mappedScene?.center||'Y9';
 const attribution=mappedScene?document.createElement('a'):null;
 if(attribution){
   attribution.className='cw-map-credit';
   attribution.href='https://www.openstreetmap.org/copyright';
   attribution.target='_blank'; attribution.rel='noopener';
   attribution.textContent='© OpenStreetMap contributors';
   (canvas.closest('.cw-preview') || canvas.parentElement).append(attribution);
 }
 const ctx=canvas.getContext('2d');let view='3D',zoom=1,panX=0,panY=0,w=0,h=0,dpr=1,frame=0,route,step=-1,showLabels=true,hit=[],gesture=null;
 let center=mappedScene?[640,558]:[835,385], activePoint=null, autoFit=true, wholeCampus=false, labelHits=[], labelBounds=[];
 // Move a small overlay above the cached canvas scene. Panning and zooming
 // reproject the leg, while the animation never repaints the campus buildings.
 const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
 let motionMarker=null, motionFrame=0, motionTime=0, lastTick=null, inView=true;
 let segment=null;
 function pauseMotion(){
   if(motionFrame)cancelAnimationFrame(motionFrame);
   motionFrame=0;lastTick=null;
 }
 function clearMotion(){
   pauseMotion();motionMarker?.remove();motionMarker=null;segment=null;motionTime=0;
 }
 function makeMarker(isTravel){
   const marker=document.createElement('span');
   marker.setAttribute('aria-hidden','true');
   marker.style.cssText='position:absolute;left:0;top:0;width:28px;height:28px;display:grid;place-items:center;pointer-events:none;transform-origin:50% 50%;z-index:1';
   marker.innerHTML=isTravel
     ? '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><circle cx="14" cy="14" r="13" fill="#081f36" stroke="#90e5ff" stroke-width="1.5"/><path d="m21 14-13 6 3-6-3-6Z" fill="#cefbff" stroke="#7fe3ff" stroke-linejoin="round"/></svg>'
     : '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><circle cx="14" cy="14" r="10" stroke="#8ce6ff" stroke-width="2"/><circle cx="14" cy="14" r="4" fill="#e4fcff"/></svg>';
   marker.dataset.travel=String(isTravel);canvas.after(marker);return marker;
 }
 function segmentVertices(){
   if(!route||step<0)return [];
   const explicit=route.stepSegments[step];
   const indices=explicit||[route.stepPointIndices[step],route.stepPointIndices[step+1]];
   const [a,b]=indices;
   if((explicit||!route.stepSegments.length)&&Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=a&&b<route.points.length){
     return route.points.slice(a,b+1);
   }
   return activePoint?[activePoint]:[];
 }
 function updateMotionPath(){
   const coords=segmentVertices();
   if(!coords.length){clearMotion();return}
   const dots=plot(coords,1);
   const lengths=[0];
   for(let i=1;i<dots.length;i++)lengths.push(lengths[i-1]+Math.hypot(dots[i][0]-dots[i-1][0],dots[i][1]-dots[i-1][1]));
   const length=lengths.at(-1),travel=length>1;
   segment={dots,lengths,length,travel,left:canvas.offsetLeft,top:canvas.offsetTop};
   if(motionMarker?.dataset.travel!==String(travel)){motionMarker?.remove();motionMarker=makeMarker(travel)}
   paintMotion();resumeMotion();
 }
 function paintMotion(){
   if(!segment||!motionMarker)return;
   const {dots,lengths,length,travel,left,top}=segment;
   let [x,y]=dots[0],angle=0,scale=1;
   if(travel){
     const period=3600;
     const progress=motionPreference.matches ? 0.5 : Math.min(1,(motionTime%period)/3000);
     const distance=length*progress;
     let i=1;
     while(i<dots.length-1&&(lengths[i]<distance||lengths[i]===lengths[i-1]))i++;
     const [ax,ay]=dots[i-1],[bx,by]=dots[i];
     const fraction=(distance-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
     x=ax+(bx-ax)*fraction;y=ay+(by-ay)*fraction;
     angle=Math.atan2(by-ay,bx-ax);
   }else if(!motionPreference.matches)scale=1+.17*Math.sin(motionTime*Math.PI/900);
   motionMarker.style.transform='translate3d('+(left+x-14)+'px,'+(top+y-14)+'px,0) rotate('+angle+'rad) scale('+scale+')';
 }
 function tickMotion(now){
   motionFrame=0;
   if(document.hidden||!inView||!segment||motionPreference.matches){lastTick=null;return}
   if(lastTick!==null)motionTime+=Math.max(0,Math.min(now-lastTick,100));
   lastTick=now;paintMotion();motionFrame=requestAnimationFrame(tickMotion);
 }
 function resumeMotion(){
   if(document.hidden||!inView||!segment||motionPreference.matches){pauseMotion();return}
   if(!motionFrame)motionFrame=requestAnimationFrame(tickMotion);
 }
 const changedMotion=()=>{paintMotion();resumeMotion()};
 motionPreference.addEventListener('change',changedMotion);
 document.addEventListener('visibilitychange',resumeMotion);
 const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting;resumeMotion();
 }):null;
 visibility?.observe(canvas);
 const overlays=canvas.closest?.('.map-panel')?.querySelectorAll('.map-hud,.view-toggle,.map-tools,.legend,.nav-panel-tabs,.nav-status,.cw-map-credit')||[];
 function proj(x,y,z=0){
 const a=view==='3D'?-.52:0, sx=(x-center[0])*Math.cos(a)-(y-center[1])*Math.sin(a), sy=(x-center[0])*Math.sin(a)+(y-center[1])*Math.cos(a);
 const scale=Math.max(.52,Math.min(w/(w<540?490:650),h/(view==='3D'?465:650)))*zoom;
 return [w*.5+panX+sx*scale,h*.54+panY+(sy*(view==='3D'?.64:1)-z*(view==='3D'?.94:0))*scale];
 }
 function path(pts,close=false){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath()}
 function poly(pts,fill,stroke=null,width=1){path(pts,true);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
 function line(pts,color,width=1){path(pts);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
 function plot(points,z=0){return points.map(([x,y])=>proj(x,y,z))}
 function roofBlock(m,u,v,width,depth,z,rise,colors){
   const ring=[[u-width/2,v-depth/2],[u+width/2,v-depth/2],[u+width/2,v+depth/2],[u-width/2,v+depth/2]].map(([x,y])=>m.at(x,y));
   const bottom=plot(ring,z),top=plot(ring,z+rise);
   for(let i=0;i<4;i++){const k=(i+1)%4;if(bottom[k][0]<bottom[i][0])poly([bottom[i],bottom[k],top[k],top[i]],colors[0],'#9cb7dc38',.45)}
   poly(top,colors[1],'#b5c8ec85',.55);
 }
 function roofEquipment(m,z,primary){
   if(view==='2D')return;
   const type=m.type;
   const metal=primary?['#36549a','#7099e9']:['#334a6b','#6981a2'];
   if(['hall','arts','wing','chapel','bar','gym'].includes(type)){
     const v=type==='arts'?m.d*.23:type==='hall'?-m.d*.12:0;
     roofBlock(m,0,v,m.w*.43,m.d*.21,z+.3,type==='chapel'?9:3.6,metal);
     if(type==='chapel'){
       const eave=[m.at(-m.w*.31,-m.d*.29),m.at(m.w*.29,-m.d*.29),m.at(m.w*.29,m.d*.27),m.at(-m.w*.31,m.d*.27)];
       const ridge=plot([m.at(-m.w*.31,0),m.at(m.w*.29,0)],z+12);
       const corners=plot(eave,z+1);
       poly([corners[0],corners[1],ridge[1],ridge[0]],'#6683b2','#a1b5d8',.8);
       poly([corners[2],corners[3],ridge[0],ridge[1]],'#425c87','#a1b5d8',.8);
     }
   }
   const v=type==='arts'?m.d*.28:-m.d*.28;
   for(let i=0;i<Math.max(2,Math.floor(m.w/25));i++){
     const u=-m.w*.37+i*8;
     roofBlock(m,u,v,5.2,4.3,z+.4,2.2,['#445472','#a1adbb']);
     const l=plot([m.at(u-1.1,v-1.1),m.at(u+1.2,v-1.1)],z+2.8);line(l,'#36465a',.75);
   }
 }
 function rect(x,y,ww,dd,a,fill,stroke){const at=(u,v)=>proj(x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a));poly([at(-ww/2,-dd/2),at(ww/2,-dd/2),at(ww/2,dd/2),at(-ww/2,dd/2)],fill,stroke,.8)}
 function ground(){
 const grad=ctx.createRadialGradient(w*.55,h*.48,20,w*.55,h*.48,Math.max(w,h)*.78);grad.addColorStop(0,mappedScene?'#263448':'#21364a');grad.addColorStop(.48,mappedScene?'#1a2737':'#13293b');grad.addColorStop(1,'#091523');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 for(let u=-400;u<2100;u+=65){line(plot([[u,-650],[u,1750]]),'#6392b70e');line(plot([[-500,u],[2100,u]]),'#6392b70e')}
 if(mappedScene){
   const surfaces={
     forest:['#233a35','#33483b'],grass:['#30443b','#46604e'],stadium:['#3f4248','#776666'],
     water:['#234454','#477481'],pitch:['#314e46','#718880'],soccer:['#375644','#849c82'],tennis:['#35534d','#8b9e90']
   };
   for(const [kind,ring] of mappedScene.landscape){
     const points=plot(ring);
     if(kind==='stream'){line(points,'#42697b',2);continue}
     const [fill,stroke]=surfaces[kind];
     poly(points,fill,stroke,.7);
     if((kind==='soccer'||kind==='tennis')&&ring.length===4){
       const [a,b,c,d]=points;
       const ab=Math.hypot(...ring[0].map((n,i)=>n-ring[1][i]));
       const bc=Math.hypot(...ring[1].map((n,i)=>n-ring[2][i]));
       const middle=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
       line(ab>bc?[middle(a,b),middle(c,d)]:[middle(b,c),middle(d,a)],stroke,.8);
     }
   }
   return;
 }
 for(const [cx,cy,rx,ry] of [[420,500,600,350],[1190,850,450,250],[122,436,240,330],[1210,-230,370,320]]){
 for(let r=.13;r<1.5;r+=.043){const pts=[];for(let i=0;i<=105;i++){const t=i*Math.PI/52.5,v=1+.096*Math.cos(3*t+r)+.071*Math.sin(5*t+.8*r)+.032*Math.cos(9*t);pts.push(proj(cx+Math.cos(t)*rx*r*v,cy+Math.sin(t)*ry*r*v))}line(pts,'#668d9c23',.7)}}
 }
 function sports(){
 if(mappedScene)return;
 const field=(x,y,breadth,length,angle,stadium)=>{
   const cs=Math.cos(angle),sn=Math.sin(angle);
   const spot=(u,v)=>[x+u*cs-v*sn,y+u*sn+v*cs];
   const track=(radius,half)=>{
     const pts=[];
     for(let i=0;i<=28;i++){const t=i*Math.PI/28;pts.push(spot(radius*Math.cos(t),half+radius*Math.sin(t)))}
     for(let i=0;i<=28;i++){const t=Math.PI+i*Math.PI/28;pts.push(spot(radius*Math.cos(t),-half+radius*Math.sin(t)))}
     return plot(pts);
   };
   if(stadium)for(let i=0;i<7;i++)poly(track(breadth*.60-i*2.2,length*.28),i===6?'#233d38':'#433d47','#897c844f',.8);
   rect(x,y,breadth,length,angle,'#273e35','#8ba3968c');
   for(let i=0;i<8;i+=2){const [cx,cy]=spot(0,length*((i+.5)/8-.5));rect(cx,cy,breadth-3,length/8,angle,'#49634a49')}
   const pitch=(a,b)=>line(plot([spot(...a),spot(...b)]),'#a5b6a4a8',.8);
   pitch([-breadth*.5,0],[breadth*.5,0]);
   const circ=[];for(let i=0;i<=35;i++){const t=i*2*Math.PI/35;circ.push(spot(Math.cos(t)*breadth*.14,Math.sin(t)*breadth*.14))}line(plot(circ),'#a5b6a499',.8);
   for(const sign of [-1,1])for(const [dx,dy] of [[.27,.15],[.13,.054]]){const end=sign*length*.5,inner=end-sign*length*dy;line(plot([spot(-breadth*dx,end),spot(-breadth*dx,inner),spot(breadth*dx,inner),spot(breadth*dx,end)]),'#a5b6a499',.9)}
 };
 field(1242,189,114,163,-.52,true);field(780,756,101,152,.62,false);
 for(const [x,y,a] of [[1006,114,.25],[1048,126,.25],[993,173,.25],[1035,185,.25],[691,830,.6],[658,874,.6]]){
   rect(x,y,34,49,a,'#28443e','#87a0989c');
   rect(x,y,25,38,a,'#294b42','#95a99e99');
   const dx=Math.cos(a)*17,dy=Math.sin(a)*17;line(plot([[x-dx,y-dy],[x+dx,y+dy]]),'#a0b1a88f',1);
 }
 }
 function roadwork(){
 const scale=Math.hypot(proj(1,0)[0]-proj(0,0)[0],proj(1,0)[1]-proj(0,0)[1]);
 if(mappedScene){
   for(const r of roads)line(plot(r),'#839bb16b',Math.max(1.1,4.2*scale));
   for(const r of roads)line(plot(r),'#3d5061',Math.max(.8,2.9*scale));
   for(const p of walkways)line(plot(p),'#a9b9b66e',Math.max(.65,1.2*scale));
   return;
 }
 for(const r of roads){line(plot(r),'#5b75864d',Math.max(4,12*scale));line(plot(r),'#283a48',Math.max(3,10*scale));ctx.setLineDash([5,5]);line(plot(r),'#8ea1b04d',.7);ctx.setLineDash([])}
 for(const p of walkways){line(plot(p),'#5c74805e',Math.max(1.4,3.1*scale))}
 }
 function campusGround(){
   if(mappedScene)return;
   const blocks=[
    [[855,217],[925,264],[990,368],[954,407],[906,421],[833,272]],
    [[745,347],[818,304],[897,447],[817,476]],
    [[757,544],[852,502],[935,464],[990,446],[1113,567],[1094,603],[900,643],[830,620]],
    [[907,230],[1075,181],[1124,265],[1040,321],[990,335]],
    [[679,137],[766,70],[824,106],[853,180],[765,246],[704,246]]
   ];
   for(const block of blocks)poly(plot(block),'#273c47','#79909b2b',.85);
   const lamplight=(x,y)=>{
     const [px,py]=proj(x,y),[tx,ty]=proj(x,y,3.7);
     line([[px,py],[tx,ty]],'#7897a2',.8);
     ctx.fillStyle='#d5ddb8';ctx.fillRect(tx-.8,ty-.8,1.6,1.2);
   };
   // Plazas and perimeter aprons are kept clear of terrain contour lines.
   for(const m of models){
     const ground=m.poly.map(([x,y])=>[m.b.x+(x-m.b.x)*1.16,m.b.y+(y-m.b.y)*1.20]);
     poly(plot(ground),'#304453','#8c9eac55',.7);
     const [px,py]=m.b.entry;lamplight(px+2,py+3);
   }
 }
 function tree(x,y,n){const [px,py]=proj(x,y),r=2+hash(n+16)*3.6;ctx.fillStyle='#071a21a5';ctx.beginPath();ctx.ellipse(px+r*.5,py,r*1.45,r*.68,0,0,Math.PI*2);ctx.fill();const crown=ctx.createRadialGradient(px-r*.45,py-r,0,px,py-r*.6,r*1.18);crown.addColorStop(0,'#385853');crown.addColorStop(.55,'#253f3e');crown.addColorStop(1,'#152d30');ctx.fillStyle=crown;ctx.beginPath();ctx.ellipse(px,py-r*.7,r,r*1.17,0,0,Math.PI*2);ctx.fill()}
 const trees=[];for(let i=0;!mappedScene&&i<2650;i++){const x=hash(i+11)*1700-100,y=hash(2*i+775)*1450-150;
 const open=(x<650&&y>310&&y<640)||(x>970&&y>790)||(x<540&&y<55)||(x>1300);
 const close=models.some(m=>Math.abs(x-m.b.x)<m.w*.61&&Math.abs(y-m.b.y)<m.d*.78);
 if(!close&&(open||hash(i*97)<.095))trees.push([x,y,i]);}
 function paintBuilding(m){
 const b=m.b,primary=(route?.from===b.id||route?.to===b.id||!route&&selected===b.id),z=m.h,base=plot(m.poly),roof=plot(m.poly,z);
 if(base.every(p=>p[0]<-10)||base.every(p=>p[0]>w+10)||base.every(p=>p[1]<-10)||roof.every(p=>p[1]>h+10))return;
 if(m.isMarker){
   const [px,py]=proj(b.x,b.y),r=primary?5:3;
   const diamond=[[px,py-r],[px+r,py],[px,py+r],[px-r,py]];
   poly(diamond,primary?'#d7e2fc':'#adbdce','#283c53',1);
   hit.push({b:b.id,poly:diamond,roof:diamond,base:diamond});
   return;
 }
 poly(base.map(([x,y])=>[x+7,y+5]),'#050d1c80');
 const sides=[];
 for(let i=0;i<m.poly.length;i++){const j=(i+1)%m.poly.length;if(base[j][0]>base[i][0])continue;sides.push([i,j,(base[i][1]+base[j][1])/2])}sides.sort((a,b)=>a[2]-b[2]);
 for(const [i,j] of sides){const a=base[i],bpt=base[j],c=roof[j],d=roof[i],lit=a[1]<bpt[1];
 const g=ctx.createLinearGradient(0,Math.min(c[1],d[1]),0,Math.max(a[1],bpt[1]));g.addColorStop(0,primary?'#45659c':lit?'#344e6c':'#28405c');g.addColorStop(1,lit?'#1d334e':'#182a40');poly([a,bpt,c,d],g,primary?'#85a8dfaa':'#6381a577',.65);
 const dist=Math.hypot(m.poly[j][0]-m.poly[i][0],m.poly[j][1]-m.poly[i][1]);
 const cols=Math.floor(dist/(mappedScene?2.7:6)),floors=Math.max(1,Math.round(z/(mappedScene?1.36:6.2)));
 const pt=(u,v)=>[a[0]+(bpt[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(bpt[1]-a[1])*u+(d[1]-a[1])*v];
 for(let f=0;f<floors;f++){line([pt(0,(f+.02)/floors),pt(1,(f+.02)/floors)],'#9bb3d03d',.55);for(let col=0;col<cols;col++){const left=(col+.20)/cols,right=(col+.81)/cols,low=(f+.23)/floors,high=(f+.70)/floors;const bright=hash(37*col+f*5+i+z);
 poly([pt(left,low),pt(right,low),pt(right,high),pt(left,high)],bright>.93?'#eadcad':bright>.65?(primary?'#c2deff':'#9ab5cc'):bright>.22?'#577da0':'#293e56')}}
 }
 const roofColor=mappedScene?mappedRoofs[b.category]||['#79899e','#4f617d']:['#52729e','#2d4369'];
 const g=ctx.createLinearGradient(roof[0][0],roof[0][1]-10,roof[2][0]+1,roof[2][1]+20);g.addColorStop(0,primary?'#709cff':roofColor[0]);g.addColorStop(1,primary?'#315bd2':roofColor[1]);poly(roof,g,primary?'#c2d8ff':'#7f9cc2',1.15);
 ctx.save();path(roof,true);ctx.clip();for(let j=-m.d*.6;j<m.d*.6;j+=6)line(plot([m.at(-m.w*.55,j),m.at(m.w*.55,j)],z+.1),'#abc4ea22',.65);
 ctx.restore();if(!mappedScene)roofEquipment(m,z,primary);
 hit.push({b:b.id,poly:roof.concat(base.slice().reverse()),roof,base});
 }
 function label(id,color,solid) {
   const b=places[id], coords=placeCoordinate(id);
   if(!validCoordinate(coords))return;
   const [x,y]=proj(...coords,modelById[id]?.h||0);
   if(x<4||x>w-4||y<4||y>h-4)return;
   const font=(solid?'700 13px':'600 11px')+' "Malgun Gothic",sans-serif';
   ctx.font=font;
   const prefix=b.code&&(solid||mappedScene)?b.code+(mappedScene?.labelSuffix||'  '):'';
   const textWidth=ctx.measureText(b.name).width+ctx.measureText(prefix).width;
   const bw=Math.ceil(textWidth)+(solid?16:8), bh=solid?25:16, gap=solid?17:3;
   const options=[
     [x-bw/2,y-bh-gap],[x-bw/2,y+gap],[x+gap,y-bh/2],[x-bw-gap,y-bh/2],
   ].map(([left,top])=>({left:Math.max(4,Math.min(w-bw-4,left)),top:Math.max(4,Math.min(h-bh-4,top)),width:bw,height:bh}));
   const intersects=r=>labelBounds.some(s=>r.left<s.left+s.width+2&&r.left+r.width+2>s.left&&r.top<s.top+s.height+1&&r.top+r.height+1>s.top);
   const box=options.find(r=>!intersects(r))||(solid?options[0]:null);
   ctx.fillStyle=color;
   ctx.beginPath();ctx.arc(x,y,solid?2.8:1.8,0,Math.PI*2);ctx.fill();
   if(!box)return;
   labelBounds.push(box);
   if(modelById[id])labelHits.push({...box,id});
   const {left,top}=box, tx=left+(solid?8:4), ty=top+(solid?17:12);
   if(solid){
     const anchor=[Math.min(left+bw,Math.max(left,x)),Math.min(top+bh,Math.max(top,y))];
     line([[x,y],anchor],color,1.15);
     ctx.fillStyle='#102037ed';ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(left,top,bw,bh,5);ctx.fill();ctx.stroke();
   }
   ctx.textAlign='left'; ctx.font=font;
   if(prefix){ctx.fillStyle=color;ctx.fillText(prefix,tx,ty)}
   const titleX=tx+ctx.measureText(prefix).width;
   if(!solid){ctx.lineWidth=3;ctx.strokeStyle='#0b1727';ctx.strokeText(b.name,titleX,ty)}
   ctx.fillStyle=solid?'#edf4ff':'#c5d3e7';ctx.fillText(b.name,titleX,ty);
 }
 function draw(){frame=0;const size=canvas.getBoundingClientRect(),changedSize=w!==size.width||h!==size.height;w=size.width;h=size.height;if(w<2||h<2){clearMotion();return}dpr=Math.min(window.devicePixelRatio||1,2);
 if(changedSize&&autoFit)fitMap();
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ground();campusGround();sports();roadwork();hit=[];
 for(const t of trees){const [a,b]=proj(t[0],t[1]);if(a>-5&&b>-5&&a<w+5&&b<h+5)tree(...t)}
 const queue=models.slice().sort((a,b)=>proj(a.b.x,a.b.y)[1]-proj(b.b.x,b.b.y)[1]);for(const m of queue)paintBuilding(m);
 if(route){
   ctx.save();
   const points=plot(route.points,1);
   if(route.schematic)ctx.setLineDash([6,5]);
   line(points,'#183122',6);
   ctx.shadowColor='#a6fa61';ctx.shadowBlur=8;line(points,'#bdf675',3.3);ctx.shadowBlur=0;
   ctx.setLineDash([]);
   for(let i=1;i<points.length;i++){
     const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);
     if(len<22)continue;
     const ux=dx/len,uy=dy/len,x=(ax+bx)/2,y=(ay+by)/2;
     line([[x-ux*3-uy*2.4,y-uy*3+ux*2.4],[x+ux*1.3,y+uy*1.3],[x-ux*3+uy*2.4,y-uy*3-ux*2.4]],'#f1ffd8',1.2);
   }
   const marker=([x,y],color,r)=>{
     const glow=ctx.createRadialGradient(x,y,0,x,y,15);glow.addColorStop(0,color+'aa');glow.addColorStop(1,color+'00');
     ctx.fillStyle=glow;ctx.fillRect(x-15,y-15,30,30);
     ctx.beginPath();ctx.arc(x,y,r+3.4,0,Math.PI*2);ctx.lineWidth=1;ctx.strokeStyle=color+'a8';ctx.stroke();
     ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#eff9ff';ctx.lineWidth=1.3;ctx.stroke();
   };
   for(const coordinate of route.stepPoints)if(validCoordinate(coordinate))marker(proj(...coordinate,1),'#b4d994',2.7);
   const from=places[route.from]?.entry||placeCoordinate(route.from), to=places[route.to]?.entry||placeCoordinate(route.to);
   if(validCoordinate(from))marker(proj(...from,1),'#5b97ff',4.6);
   if(validCoordinate(to))marker(proj(...to,1),'#c6fb77',4.6);
   const leg=segmentVertices();
   if(leg.length>1){
     if(route.schematic)ctx.setLineDash([6,5]);
     const highlighted=plot(leg,1);
     line(highlighted,'#16334e',7);line(highlighted,'#88e3ff',4.2);
   }
   ctx.restore();
 }
 labelBounds=[];labelHits=[];
 for(const element of overlays){
   const rect=element.getBoundingClientRect();
   if(rect.width&&rect.height)labelBounds.push({left:rect.left-size.left,top:rect.top-size.top,width:rect.width,height:rect.height});
 }
 if(route){if(route.from!==route.to)label(route.from,'#8cafff',true);label(route.to,'#c5f47d',true)}
 else if(selected)label(selected,'#96b5ff',true);
 if(showLabels){
   const limit=mappedScene ? Math.max(3,Math.min(w<540?5:13,Math.floor(w*h/47000))) : Infinity;
   const start=labelHits.length;
   for(const b of labelOrder){
     if(labelHits.length-start>=limit)break;
     if(mappedScene && zoom<1.1 && !landmarks.has(b.id))continue;
     if(b.id!==route?.from&&b.id!==route?.to&&(route||b.id!==selected))label(b.id,'#9baec9',false);
   }
 }
 updateMotionPath();
 }
 function render(){if(!frame)frame=requestAnimationFrame(draw)}
 function fitMap(){
   panX=0;panY=0;zoom=1;
   if(!w||!h)return;
   let bounds=[];
   const fitRoute=route&&!wholeCampus;
   if(fitRoute){
     bounds=[...route.points,...route.stepPoints].filter(validCoordinate);
     for(const id of [route.from,route.to]){
       const anchor=placeCoordinate(id);
       if(validCoordinate(anchor))bounds.push(anchor,[...anchor,modelById[id]?.h||0]);
     }
   }
   if(!bounds.length)for(const model of models)for(const [x,y] of model.poly)bounds.push([x,y],[x,y,model.h]);
   const screen=bounds.map(point=>proj(...point));
   const xs=screen.map(point=>point[0]),ys=screen.map(point=>point[1]);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   const padX=Math.min(w*.19,fitRoute?56:27), padY=Math.min(h*.19,fitRoute?62:36);
   const maximum=fitRoute?(mappedScene?4:1.24):1.35;
   zoom=Math.max(.12,Math.min(maximum,(w-2*padX)/Math.max(1,right-left),(h-2*padY)/Math.max(1,bottom-top)));
   panX=-zoom*((left+right)/2-w*.5);
   panY=-zoom*((top+bottom)/2-h*.54)-h*.04;
 }
 function reset(){
   wholeCampus=false;autoFit=true;fitMap();
   render();
 }
 const resize=new ResizeObserver(render);resize.observe(canvas);
 const point=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 const contacts=new Map();
 const contactDistance=()=>{const [a,b]=contacts.values();return b?Math.hypot(a[0]-b[0],a[1]-b[1]):0};
 const down=e=>{
   const [x,y]=point(e);contacts.set(e.pointerId,[x,y]);
   gesture={x,y,panX,panY,pinch:contacts.size>1,distance:contactDistance(),zoom};
   canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
 };
 const move=e=>{
   if(!gesture||!contacts.has(e.pointerId))return;
   const [x,y]=point(e);contacts.set(e.pointerId,[x,y]);
   autoFit=false;
   if(contacts.size>1){zoom=Math.max(.12,Math.min(maxZoom,gesture.zoom*contactDistance()/Math.max(1,gesture.distance)))}
   else{panX=gesture.panX+x-gesture.x;panY=gesture.panY+y-gesture.y}
   render();
 };
 const inside=(x,y,p)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])v=!v}return v};
 const up=e=>{
   if(!gesture)return;
   const [x,y]=point(e);
   if(e.type==='pointerup'&&!gesture.pinch&&Math.hypot(x-gesture.x,y-gesture.y)<5){
     const named=labelHits.find(r=>x>=r.left&&x<=r.left+r.width&&y>=r.top&&y<=r.top+r.height);
     const building=hit.slice().reverse().find(p=>inside(x,y,p.roof)||inside(x,y,p.base)||inside(x,y,p.poly));
     if(named||building)onSelect(named?.id||building.b);
   }
   contacts.delete(e.pointerId);
   const first=contacts.values().next().value;
   gesture=first?{x:first[0],y:first[1],panX,panY,pinch:true,distance:contactDistance(),zoom}:null;
   canvas.style.cursor=gesture?'grabbing':'grab';
 };
 const wheel=e=>{e.preventDefault();api.zoomBy(e.deltaY<0?1.12:1/1.12)};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});canvas.style.cursor='grab';canvas.style.touchAction='none';
 const api={
   setRoute(from,to,points=[],stepPoints=[],geometrySource='',stepPointIndices=[],stepSegments=[]){
     const vertices=Array.isArray(points)&&points.every(validCoordinate)?points:[];
     const steps=Array.isArray(stepPoints)?stepPoints:[];
     const key=JSON.stringify([from,to,vertices,steps,geometrySource,stepPointIndices,stepSegments]);
     if(route?.key===key)return;
     clearMotion();
     route={from,to,points:vertices,stepPoints:steps,stepPointIndices,stepSegments,key,schematic:geometrySource==='student-pins'};
     step=-1;activePoint=null;reset();
   },
   setStep(index,activeCoordinate=null){
     if(!route)return;
     const coordinate=arguments.length>1?activeCoordinate:(route.stepPoints.length?route.stepPoints[index]:route.points[index]);
     const next=index>=0&&validCoordinate(coordinate)?coordinate:null;
     if(step===index&&activePoint?.[0]===next?.[0]&&activePoint?.[1]===next?.[1])return;
     clearMotion();step=index;activePoint=next;
     if(next&&w&&h){
       const [x,y]=proj(...next);
       if(x<w*.16||x>w*.84||y<h*.15||y>h*.85){
         autoFit=false;center=next;panX=0;panY=0;
       }
     }
     render();
   },
   clearRoute(){if(route){clearMotion();route=null;step=-1;activePoint=null;reset()}},
   select(id){
     selected=id;const point=placeCoordinate(id);
     if(validCoordinate(point)){autoFit=false;center=point;panX=0;panY=0;zoom=Math.max(zoom,.9)}
     render();
   },
   setView(v){view=v;if(autoFit)fitMap();render()},
   showOverview(){wholeCampus=true;autoFit=true;fitMap();render()},
   zoomBy(f){
     autoFit=false;
     const next=Math.max(.12,Math.min(maxZoom,zoom*f)),ratio=next/zoom;
     panX*=ratio;panY=(panY+h*.04)*ratio-h*.04;zoom=next;render();
   },
   reset,setLabels(v){showLabels=v;render()},
   destroy(){
     attribution?.remove();
     clearMotion();visibility?.disconnect();motionPreference.removeEventListener('change',changedMotion);
     document.removeEventListener('visibilitychange',resumeMotion);resize.disconnect();if(frame)cancelAnimationFrame(frame);
     canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
     canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);
   }
 };
 render();return api;
}
