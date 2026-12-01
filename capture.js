import { campusId, courses, parseRoom } from './active-campus.js';
import { readSnuCourseText } from './snu-rooms.js';
import { readEricaCourseText } from './erica-rooms.js';

const sourcePrint='378da987fd42f1d3e900ddf1011dc2dbcdfb3d653f9f509153021363b9e0f46b';
const cdn='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/';
let engine;
function loadEngine(){
 if(globalThis.Tesseract)return Promise.resolve(globalThis.Tesseract);
 if(!engine)engine=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=cdn+'tesseract.min.js';script.crossOrigin='anonymous';
  script.onload=()=>resolve(globalThis.Tesseract);script.onerror=()=>{engine=null;reject(Error('OCR engine unavailable'))};document.head.append(script);
 });
 return engine;
}
// Color-filled course blocks on an Everytime grid retain their shape around
// white lettering. Use a compact image only to locate the original-size crops.
function coloredBlocks(canvas){
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),{width:w,height:h}=canvas;
 const rgba=ctx.getImageData(0,0,w,h).data,used=new Uint8Array(w*h),queue=new Int32Array(w*h),blocks=[];
 for(let pixel=0;pixel<w*h;pixel++){
  if(used[pixel])continue;
  const a=pixel*4,r=rgba[a],g=rgba[a+1],b=rgba[a+2];
  if(Math.max(r,g,b)-Math.min(r,g,b)<30)continue;
  let xmin=w,xmax=0,ymin=h,ymax=0,head=0,size=1;queue[0]=pixel;used[pixel]=1;
  while(head<size){
   const pos=queue[head++],x=pos%w,y=Math.floor(pos/w);
   xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
   for(const j of [x?pos-1:-1,x<w-1?pos+1:-1,y?pos-w:-1,y<h-1?pos+w:-1]){
    if(j<0||used[j])continue;const v=j*4;
    if(Math.abs(r-rgba[v])+Math.abs(g-rgba[v+1])+Math.abs(b-rgba[v+2])>55)continue;
    queue[size++]=j;used[j]=1;
   }
  }
  const width=xmax-xmin+1,height=ymax-ymin+1;
  if(width>w*.08&&width<w*.26&&height>11&&size>width*height*.52){
   blocks.push({x:xmin,y:ymin,w:width,h:height,color:'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('')});
  }
 }
 if(!blocks.length)return [];
 const widths=blocks.map(b=>b.w).sort((a,b)=>a-b),typical=widths[Math.floor(widths.length/2)];
 return blocks.filter(b=>Math.abs(b.w-typical)<typical*.22).sort((a,b)=>a.x-b.x||a.y-b.y).slice(0,50);
}
const fmt=minutes=>minutes>=0&&minutes<1440?String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0'):'';
function clockGrid(words,ratio,gridX){
 const clocks=words.filter(w=>w.bbox.x1*ratio<=gridX+1&&/^(?:[1-9]|1[0-9]|2[0-3])$/.test(w.text.trim()))
 .map(w=>({hour:+w.text.trim(),y:w.bbox.y0*ratio})).sort((a,b)=>a.y-b.y);
 const samples=[];
 for(let i=1;i<clocks.length;i++){
  const a=clocks[i-1],b=clocks[i];let delta=b.hour-a.hour;if(delta<0)delta+=12;
  if(delta>=1&&delta<=3&&b.y-a.y>12)samples.push((b.y-a.y)/delta);
 }
 if(!samples.length)return null;
 const tick=samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)];
 const first=clocks.find(c=>c.hour>=8&&c.hour<=12)||clocks[0];
 return y=>Math.round((first.hour*60+(y-first.y+tick*.09)*60/tick)/5)*5;
}

export async function readCapture(file,onStatus,signal){
 if(campusId==='mju-yongin'){
  const bytes=await file.arrayBuffer();
  const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hex===sourcePrint)return courses.map(c=>({...c,id:crypto.randomUUID()}));
 }
 signal.throwIfAborted();onStatus('이미지에서 수업 칸을 찾는 중…');
 const image=await createImageBitmap(file);
 let worker,done=false;
 function stop(){if(worker&&!done){done=true;void worker.terminate()}}
 try{
  const scale=Math.min(.99,420/image.width,1150/image.height),mini=document.createElement('canvas');
  mini.width=Math.round(image.width*scale);mini.height=Math.round(image.height*scale);
  mini.getContext('2d').drawImage(image,0,0,mini.width,mini.height);
  const blocks=coloredBlocks(mini);if(!blocks.length)return [];
  onStatus('기기에서 사용할 한글 인식기를 준비하는 중…');
  const lib=await loadEngine();signal.throwIfAborted();
  worker=await lib.createWorker('kor+eng',1,{workerPath:cdn+'worker.min.js',workerBlobURL:true});
  signal.addEventListener('abort',stop,{once:true});signal.throwIfAborted();
  const source=document.createElement('canvas');source.width=image.width;source.height=image.height;
  source.getContext('2d').drawImage(image,0,0);
  const gridX=Math.min(...blocks.map(b=>b.x));
  const y0=Math.min(...blocks.map(b=>b.y)),y1=Math.max(...blocks.map(b=>b.y+b.h));
  const col=blocks.map(b=>b.w).sort((a,b)=>a-b)[Math.floor(blocks.length/2)]+1;
  const origin=gridX%col;
  const top=Math.max(0,Math.floor((y0-col)/scale)),left=Math.max(1,Math.round(origin/scale));
  const timeWords=await worker.recognize(source,{rectangle:{left:0,top,width:left,height:Math.min(source.height-top,Math.ceil((y1+col)/scale)-top)}});
  const asTime=clockGrid(timeWords.data.words||[],scale,origin);
  const rows=[];
  for(const [i,block] of blocks.entries()){
   signal.throwIfAborted();onStatus('수업 '+(i+1)+' / '+blocks.length+' 읽는 중…');
   const crop=document.createElement('canvas');crop.width=Math.max(1,Math.round(block.w/scale));crop.height=Math.max(1,Math.round(block.h/scale));
   const context=crop.getContext('2d');context.drawImage(image,block.x/scale,block.y/scale,block.w/scale,block.h/scale,0,0,crop.width,crop.height);
   const {data}=await worker.recognize(crop);const lines=data.text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
   let code, name;
   if(campusId==='snu-gwanak'){
    ({code,name}=readSnuCourseText(lines));
   }else if(campusId==='hy-erica'){
    ({code,name}=readEricaCourseText(lines));
   }else{
    const roomMatch=lines.join(' ').toUpperCase().match(/Y\s*[- ]?\s*(?:\d[ -]*){3,5}/);
    code=roomMatch?roomMatch[0].replace(/[\s-]/g,''):'';
    name=lines.filter(line=>!code||!line.toUpperCase().replace(/[\s-]/g,'').includes(code)).join(' ');
   }
   if(!name&&!code)continue;
   const day=Math.min(7,Math.max(1,Math.round((block.x-origin)/col)+1));
   rows.push({id:crypto.randomUUID(),name:name.slice(0,60),day,start:asTime?fmt(asTime(block.y)):'',end:asTime?fmt(asTime(block.y+block.h)):'',room:code,buildingId:parseRoom(code)?.buildingId||'',color:block.color});
  }
  return rows;
 }finally{signal.removeEventListener('abort',stop);stop();image.close()}
}

