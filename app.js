import { campusId, campusInfo, campusSource, buildings, buildingById, parseRoom, roads, walkways, getTransfer, koreaClock, timeMinutes, transitStops, transitSource } from './active-campus.js';
import { mountTimetable, getTimetable } from './timetable.js';
import { icon, fillIcons } from './icons.js';

import { seedRoutes as allSeeds } from './community.js';
import { navigationRoute, prepareNavigationRoute } from './routing.js';
import { attachStepPinEditor } from './step-pin-editor.js';
import { mapShell, summaryView, guideView, setGuideChrome } from './navigation-view.js';
import { mountCampusSelection, getCampusPreference, applyCampusTheme } from './onboarding.js';

const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayNames = ['','월','화','수','목','금','토','일'];
const seedRoutes = allSeeds.filter(route => route.campusId === campusId);
const routesUrl = './api/routes?campus=' + encodeURIComponent(campusId);
const arrivalKey = campusId === 'mju-yongin' ? 'cw-arrived' : 'cw-arrived:' + campusId;
const locations = { ...buildingById, ...Object.fromEntries(transitStops.map(stop => [stop.id,stop])) };
const point = (id,room='') => ({id,room});
const coursePlace = course => point(parseRoom(course.room)?.buildingId || course.buildingId,course.room);
const state = {
 mode:'pin', from:point(campusInfo.origin), to:point(campusInfo.destination), panel:'route', view:'map', selected:campusInfo.origin, room:'',
 day:koreaClock().day, routes:[...seedRoutes], chosen:null, navigation:null, step:0, transferId:null,
 transitFrom:campusInfo.transitOrigin, sharedFrom:'', sharedTo:'', apiError:false, pinTarget:null, pair:null,
 pinFrom:point(campusInfo.origin), pinTo:point(campusInfo.destination), started:0
};
let campus=getCampusPreference(), selectionCleanup=null, currentTransfer=null;
document.title = campus ? 'CampusWay · ' + campusInfo.university + ' ' + campusInfo.name : 'CampusWay · 학교·캠퍼스 선택';
$('#footer-campus').textContent = campusInfo.university + ' ' + campusInfo.name;
$('#campus-source').href = campusSource;
if (campusId !== 'mju-yongin') {
  const note = document.createElement('small');
  note.className = 'map-data-note';
  note.textContent = '건물 높이는 일부 추정값이에요. 도보 안내는 건물 주변 보행로까지 이어져요.';
  $('#campus-source').before(note);
}
$('#map-view').innerHTML=mapShell(campusInfo, buildingById[campusInfo.origin].name, buildingById[campusInfo.destination].name);
function timetablePairs(){
 const pairs=[],schedule=getTimetable();
 for(let day=1;day<=7;day++){
   const daily=schedule.filter(c=>Number(c.day)===day).sort((a,b)=>a.start.localeCompare(b.start));
   for(let i=1;i<daily.length;i++){
     const a=daily[i-1],b=daily[i];
     if(a.end>b.start || !buildingById[coursePlace(a).id] || !buildingById[coursePlace(b).id])continue;
     pairs.push({a,b,key:a.id+'|'+b.id, gap:timeMinutes(b.start)-timeMinutes(a.end)});
   }
 }
 return pairs;
}
function choosePair(pair){
 state.mode='timetable';state.pair=pair??null;
 setEndpoints(pair?coursePlace(pair.a):point(''),pair?coursePlace(pair.b):point(''));
}
function switchMode(mode){
 if(mode==='timetable'){
   const pairs=timetablePairs();
   choosePair(pairs.find(p=>p.key===state.pair?.key)||pairs.find(p=>p.a.room==='Y2532'&&p.b.room==='Y9129')||pairs.find(p=>p.a.day===koreaClock().day)||pairs[0]);
 }else{
   state.mode='pin';setEndpoints(state.pinFrom,state.pinTo);
 }
 renderMap();
}
function openPairs(){
 const pairs=timetablePairs();
 openDialog('<h2>이동할 수업 선택</h2><div class="rows gap-top">'+(pairs.length?pairs.map((p,i)=>'<button class="shared-row" data-pair="'+i+'">'+icon('calendar')+'<div><strong>'+esc(p.a.name)+' → '+esc(p.b.name)+'</strong><span>'+dayNames[p.a.day]+'요일 '+esc(p.a.end)+' → '+esc(p.b.start)+' · '+esc(p.a.room)+' → '+esc(p.b.room)+'</span></div></button>').join(''):'<p class="empty">같은 날에 이어지는 두 수업을 시간표에 등록해 주세요.</p>')+'</div><a class="ghost-link gap-top" href="#timetable" id="edit-pairs">시간표 열기</a>');
 $('#edit-pairs').onclick=closeDialog;
 all('[data-pair]').forEach(btn=>btn.onclick=()=>{choosePair(pairs[Number(btn.dataset.pair)]);closeDialog();renderMap()});
}
const dlg = $('#dialog'), dialogBody = $('#dialog-content');
let timetableCleanup, toastTimer, campusMap, mapLoading;
fillIcons();
function toast(message){const box=$('#toast');box.textContent=message;box.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('show'),2600)}
function openDialog(html){dialogBody.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function closeDialog(){if(dlg.open)dlg.close()}
$('.dlg-close').onclick=closeDialog;
dlg.addEventListener('click',e=>{if(e.target===dlg)closeDialog()});
function heading(tag,title){return '<div class="secondary-head"><div class="kicker"><span></span>'+tag+'</div><h1>'+title+'<span class="heading-stop">.</span></h1></div>'}
function nameOf(id) {
 const place=locations[id];
 if(!place)return '';
 if(campusId==='hy-erica' && buildingById[id])return place.name+' ('+place.code+')';
 return campusId==='snu-gwanak' && buildingById[id] && !place.name.includes(id+'동') ? place.name+' ('+id+'동)' : place.name;
}
function options(selected, includeStops=false){return (includeStops?[...buildings,...transitStops]:buildings).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+' · '+esc(p.code||p.direction)+'</option>').join('')}
function available(r,date=new Date()){
  const now=koreaClock(date),days=r.days||[],current=now.minutes;
  const opens=timeMinutes(r.opens),closes=timeMinutes(r.closes);
  if(!Number.isFinite(opens)||!Number.isFinite(closes))return !days.length||days.includes(now.day);
  if(opens<=closes)return (!days.length||days.includes(now.day))&&current>=opens&&current+r.minutes<=closes;
  const afterMidnight=current<closes,openingDay=afterMidnight?(now.day+5)%7+1:now.day;
  return (!days.length||days.includes(openingDay))&&(afterMidnight?current+r.minutes<=closes:current>=opens&&current+r.minutes<=1440+closes);
}
function rankReports(a,b){
 return (a.minutes??Infinity)-(b.minutes??Infinity) || (b.date||'').localeCompare(a.date||'') || a.id.localeCompare(b.id);
}
function sharedMatches(from,to){return state.routes.filter(r=>r.from===from&&r.to===to&&available(r)).sort(rankReports)}
function resolveRoute(from,to,chosen=null){return navigationRoute(from,to,sharedMatches(from,to),chosen)}
function activeRoute(){return resolveRoute(state.from.id,state.to.id,state.chosen)}
function timing(r){return Number.isFinite(r.minutes)?r.minutes+'분 · 실측':'도보 시간 미측정'}
function setEndpoints(from,to){
 Object.assign(state,{from,to,panel:'route',navigation:null,step:0,chosen:null,transferId:null,pinTarget:null});
 if(state.mode==='pin'){state.pinFrom=from;state.pinTo=to}
}
function choosePin(which,id,room=''){
 state.mode='pin';const chosen=point(id,room);
 setEndpoints(which==='from'?chosen:state.pinFrom,which==='to'?chosen:state.pinTo);
 if(which==='from'){state.pinTarget='to';toast('지도에서 도착 건물을 선택하세요.')}
 renderMap();
}
function onMapPin(id){
 if(state.navigation)return;
 if(state.pinTarget&&state.mode==='pin'){choosePin(state.pinTarget,id);return}
 selectPlace(id);
}
function showMap(){if(location.hash!=='#map')location.hash='map';else renderMap()}
function selectPlace(id,room=''){if(!buildingById[id])return;Object.assign(state,{selected:id,room,panel:'info',navigation:null,transferId:null});showMap()}
function renderMap(){
 if(!campusMap&&!mapLoading){
   mapLoading=import('./campus-map.js').then(({createCampusMap})=>{
     campusMap=createCampusMap($('#campus-canvas'),{campusId,selected:state.from.id||campusInfo.origin,onSelect:onMapPin});
     if(state.view==='map'){
       renderMap();
       if(campusId==='mju-yongin'&&!state.navigation&&state.panel==='route'&&state.mode==='pin')campusMap.showOverview();
     }
   }).catch(()=>{toast('지도 로딩에 실패했어요. 페이지를 새로고침해 주세요.')});
 }
 const r=state.navigation||activeRoute();
 if(campusMap){
   if(state.panel==='route'&&state.from.id&&state.to.id){
     campusMap.setRoute(state.from.id,state.to.id,r?.points||[],r?.stepPoints||[],r?.geometrySource,r?.stepPointIndices,r?.stepSegments);
     campusMap.setStep(state.navigation?state.step:-1,state.navigation?r.stepPoints?.[state.step]??null:null);
   }else if(state.panel==='info'){campusMap.clearRoute();campusMap.select(state.selected)}
   else campusMap.clearRoute();
 }
 $('.legend').hidden=state.panel!=='route'||!r?.points?.length;
 all('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===state.panel)));
 setGuideChrome(Boolean(state.navigation),state.mode);
 const routeLine=$('.route-line')?.parentElement;if(routeLine&&r)routeLine.lastChild.textContent=r.geometrySource==='landmark-plan'?'제보 경유지 연결':r.geometrySource==='student-pins'?'제보 핀 연결':'이동 경로';
 if(state.panel==='info')renderInfo();else if(state.navigation)renderGuide();else renderRoute();
 renderAgenda();renderTransfer();
}
function renderRoute(){
 const pair=state.pair,r=activeRoute(),roomText=p=>p.room?[p.room,parseRoom(p.room)?.roomLabel].filter(Boolean).join(' · '):'';
 if(state.mode==='timetable'&&!pair){
   $('#route-content').innerHTML='<div class="detail"><h2>시간표 이동</h2><p>같은 날에 이어지는 수업을 등록하면 두 강의실 사이의 학생 지름길을 찾을 수 있어요.</p><a class="ghost-link" href="#timetable">시간표 등록하기</a></div>';return;
 }
 $('#route-content').innerHTML=summaryView({
   from:nameOf(state.from.id),to:nameOf(state.to.id),fromRoom:roomText(state.from),toRoom:roomText(state.to),
   route:r,mode:state.mode,choices:sharedMatches(state.from.id,state.to.id).length,
   pairLabel:pair?dayNames[pair.a.day]+'요일 '+pair.a.end+' → '+pair.b.start+' · 수업 사이 '+pair.gap+'분':'',
   pinHint:state.pinTarget?'지도에서 '+(state.pinTarget==='from'?'출발':'도착')+' 건물을 누르세요.':''
 });
}
function renderInfo(){
 const b=buildingById[state.selected],parsed=parseRoom(state.room);
 $('#route-content').innerHTML='<div class="detail"><span class="detail-code">'+esc(b.code)+'</span><h2>'+esc(b.name)+'</h2><p>'+esc(b.description)+'</p><div class="info-grid"><div><small>시설 구분</small><strong>'+esc(b.category)+'</strong></div><div><small>'+(parsed?'강의실':'캠퍼스')+'</small><strong>'+esc(parsed?.roomLabel||campusInfo.name)+'</strong></div></div>'+(state.room?'<div class="explain">'+esc(state.room)+' · '+esc(parsed?.label||b.name)+'</div>':'')+'<button class="primary-btn" data-act="to-selected">'+icon('flag')+'도착지로 설정</button><button class="secondary-btn" data-act="from-selected">출발지로 설정</button><button class="ghost-link" data-pick="info">'+icon('search')+' 다른 건물 찾기</button></div>';
}
function openChoices(){
 const reports=sharedMatches(state.from.id,state.to.id);
 openDialog('<h2>학생 제보 경로</h2><p class="explain">'+esc(nameOf(state.from.id))+' → '+esc(nameOf(state.to.id))+'</p><div class="rows gap-top">'+(reports.map(r=>'<button class="shared-row" data-choice="'+esc(r.id)+'">'+icon('route')+'<div><strong>'+esc(r.title||r.departure+' → '+r.arrival)+'</strong><span>'+esc(r.steps.length)+'단계 · '+esc(timing(r))+'</span></div>'+icon('chevron-right')+'</button>').join('')||'<p class="empty">공유된 경로가 없어요.</p>')+'</div><button class="ghost-link gap-top" data-act="share">'+icon('plus')+'직접 걸어본 길 등록</button>');
}
function startGuide(route,transferId=null){
 if(!transferId&&state.mode==='timetable'&&state.pair&&currentTransfer?.previous.id===state.pair.a.id&&currentTransfer.next.id===state.pair.b.id)transferId=currentTransfer.id;
 if(!route||!route.steps.length)return;
 route=route.kind?route:prepareNavigationRoute(route);
 Object.assign(state,{navigation:route,transferId,step:0,started:Date.now(),panel:'route',pinTarget:null});
 closeDialog();showMap();campusMap?.reset();
}
function renderGuide(){
 const r=state.navigation,room=parseRoom(state.to.room),i=state.step;
 let title=r.steps[i];
 if(r.id==='arts-hambak-stairs'&&i===r.steps.length-1&&state.to.room!=='Y9129')title='함박관에 들어가 한 층 더 내려가면 제보 경로의 도착점인 1층이에요.';
 $('#route-content').innerHTML=guideView({title,instruction:i===0&&state.from.room?'출발 강의실 · '+(parseRoom(state.from.room)?.label||state.from.room):'',
   index:i,total:r.steps.length,route:r,from:nameOf(r.from),to:nameOf(r.to),
   warning:i===0?r.warning:'',roomLabel:room?room.code+' · '+room.label:''});
}
function finishGuide(){
 const elapsed=Math.floor(Math.max(0,Date.now()-state.started)/1000),room=parseRoom(state.to.room),dest=nameOf(state.to.id);
 const {steps,sourceLabel}=state.navigation;
 if(state.transferId){dismissed=state.transferId;try{localStorage.setItem(arrivalKey,dismissed)}catch{}}
 Object.assign(state,{navigation:null,transferId:null,step:0});renderMap();
 openDialog('<div class="detail"><span class="recommended">'+icon('check')+'안내 완료</span><h2>'+esc(dest)+' 도착</h2><p>'+esc(room?room.code+' · '+room.label:dest)+'</p><div class="info-grid"><div><small>안내 시작부터 도착까지</small><strong>'+Math.floor(elapsed/60)+'분 '+elapsed%60+'초</strong></div><div><small>'+esc(sourceLabel)+'</small><strong>'+steps.length+'단계</strong></div></div><button class="primary-btn gap-top" data-act="close">지도 보기</button></div>');
}
function openPicker(kind){
 openDialog('<h2>'+({from:'출발지 선택',to:'도착지 선택',info:'건물과 강의실 검색'}[kind])+'</h2><label class="search-box">'+icon('search')+'<input id="place-query" autocomplete="off" placeholder="예: '+esc(campusInfo.searchHint)+'" aria-label="건물명 또는 강의실 코드"></label><div class="result-list" id="place-results"></div>');
 if(kind!=='info'){
   const mapPick=document.createElement('button');mapPick.className='secondary-btn';mapPick.textContent='지도에서 '+(kind==='from'?'출발':'도착')+' 핀 선택';$('#place-results').before(mapPick);
   mapPick.onclick=()=>{state.mode='pin';state.pinTarget=kind;state.panel='route';closeDialog();renderMap()};
 }
 const input=$('#place-query'),list=$('#place-results');
 let searchOrigin=buildingById[state.from.id]?state.from:state.pinFrom;
 function update(){
 const query=input.value.trim(),code=query.replace(/\s/g,'').toUpperCase(),room=parseRoom(query);
 const buildingCode=campusId==='hy-erica'?code.replace(/^Y(?=\d{3}$)/,''):code.replace(/동$/,'');
 const choices=room?[room.building]:buildings.filter(b=>!query||b.name.includes(query)||String(b.code).toUpperCase().startsWith(code)||b.id===buildingCode||(Array.isArray(b.aliases)?b.aliases:[]).some(alias=>alias.includes(query))||b.category.includes(query)||(query==='예체능관'&&b.id==='Y6'));
 list.innerHTML=choices.length?choices.map(b=>'<button class="result-row" data-place="'+b.id+'">'+icon('building')+'<div><strong>'+esc(room?.label||b.name)+'</strong><small>'+esc(room?.code||b.category)+'</small></div><code class="small-code">'+esc(b.id)+'</code></button>').join(''):'<div class="empty">일치하는 건물이나 강의실이 없어요.</div>';
 if(kind==='info'&&room){
   const quick=document.createElement('div');
   quick.className='room-quick-guide';
   quick.innerHTML='<strong>'+esc(room.code)+' · '+esc(room.label)+'</strong><label>출발 건물<select class="form-control" aria-label="길안내 출발 건물">'+options(searchOrigin.id)+'</select></label><p class="room-quick-summary" aria-live="polite"></p><button type="button" class="primary-btn" data-room-go></button>';
   list.prepend(quick);
   const origin=$('select',quick),action=$('[data-room-go]',quick),summary=$('.room-quick-summary',quick);
   function refresh(){
     const route=resolveRoute(searchOrigin.id,room.buildingId);
     summary.textContent=route?route.sourceLabel+' · '+route.etaLabel:searchOrigin.id===room.buildingId?'같은 건물 안에서 '+room.roomLabel+' 안내 표지를 따라가세요.':'이 구간의 보행로 정보가 없어요. 도착 건물을 지도에서 확인할 수 있어요.';
     action.textContent=route?'길안내 시작':'강의실 위치 보기';
     action.onclick=()=>{
       state.mode='pin';setEndpoints(searchOrigin,point(room.buildingId,room.code));closeDialog();
       if(route)startGuide(route);else selectPlace(room.buildingId,room.code);
     };
   }
   origin.onchange=()=>{searchOrigin=point(origin.value);refresh()};refresh();
 }
 list.querySelectorAll('[data-place]').forEach(el=>el.onclick=()=>{const id=el.dataset.place;closeDialog();if(kind==='info')selectPlace(id,room?.code||'');else{choosePin(kind,id,room?.code||'')}});
 }
 input.oninput=update;input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();list.querySelector('button')?.click()}};update();input.focus();
}
function navigateToClass(c){
 const pair=timetablePairs().find(p=>p.b.id===c.id);
 if(!pair){selectPlace(coursePlace(c).id,c.room);return}
 choosePair(pair);showMap();
}
function openCourse(c){
 const info=parseRoom(c.room),id=info?.buildingId||c.buildingId;
 openDialog('<h2>'+esc(c.name)+'</h2><div class="info-grid"><div><small>수업 시간</small><strong>'+dayNames[c.day]+' '+esc(c.start)+'–'+esc(c.end)+'</strong></div><div><small>강의실 코드</small><strong>'+esc(c.room)+'</strong></div></div><p class="explain gap-top">'+icon('pin')+' '+esc(info?.label||nameOf(id)+' '+c.room)+'</p><div class="actions"><button class="secondary-btn" id="course-place">건물 보기</button><button class="primary-btn" id="course-route">'+icon('compass')+'길찾기</button></div>');
 $('#course-place').onclick=()=>{closeDialog();selectPlace(id,c.room)};
 $('#course-route').onclick=()=>{closeDialog();navigateToClass(c)};
}
function renderAgenda(){
 const clock=koreaClock(),day=state.day,schedule=getTimetable(),items=schedule.filter(c=>c.day===day).sort((a,b)=>a.start.localeCompare(b.start));
 $('#agenda-title').textContent=day===clock.day?'오늘의 수업':dayNames[day]+'요일 수업';
 $('#agenda-count').textContent=items.length;
 const date=new Date(clock.date+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+day-clock.day);
 $('#agenda-date').textContent=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'long'}).format(date);
 const week=[1,2,3,4,5,...[6,7].filter(d=>clock.day===d||schedule.some(c=>d===c.day))];
 $('#day-picks').innerHTML=week.map(d=>'<button data-day="'+d+'" aria-label="'+dayNames[d]+'요일" aria-pressed="'+(d===day)+'">'+dayNames[d]+'</button>').join('');
 $('#agenda-cards').innerHTML=items.length?items.map((c,i)=>'<button class="course-tile" data-course="'+i+'" style="--course:'+(/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#87a6ff')+'"><div><span class="course-time">'+esc(c.start)+' – '+esc(c.end)+'</span><strong>'+esc(c.name)+'</strong><span class="course-room">'+icon('pin')+'<b>'+esc(nameOf(parseRoom(c.room)?.buildingId||c.buildingId))+'</b><code>'+esc(c.room)+'</code></span></div>'+icon('chevron-right')+'</button>').join(''):'<div class="empty">'+(schedule.length?'이날은 등록된 수업이 없어요.':'시간표를 등록하면 다음 강의실을 안내해요.')+'</div>';
 all('[data-course]').forEach(b=>b.onclick=()=>openCourse(items[Number(b.dataset.course)]));
}
let dismissed=null;try{dismissed=localStorage.getItem(arrivalKey)}catch{}
function renderTransfer(){
 const t=getTransfer(getTimetable(),new Date(),dismissed,resolveRoute),target=$('#transfer');
 currentTransfer=t;renderHud();
 if(!t||state.navigation){target.innerHTML='';return}
 const where=parseRoom(t.next.room)?.label||t.next.room;
 const time=t.remaining>0?'시작까지 '+t.remaining+'분':'시작 후 '+(-t.remaining)+'분';
 target.innerHTML='<div class="transfer-banner '+t.status+'">'+icon('clock')+'<strong>'+esc(t.message)+'</strong><span>'+esc(t.next.name)+' · '+esc(where)+' · '+esc(t.next.start)+' · '+time+(t.minutes!=null?' · 예상 이동 '+t.minutes+'분':'')+(t.slack!=null&&t.remaining>0?(t.slack<0?' · 도보 기준 약 '+(-t.slack)+'분 늦어요':' · '+t.slack+'분 여유'):'')+'</span><button class="ghost-link" id="transfer-go">'+(t.route?'길안내 시작':'강의실 확인')+'</button></div>';
 $('#transfer-go').onclick=()=>{if(t.route){choosePair({a:t.previous,b:t.next,key:t.previous.id+'|'+t.next.id,gap:timeMinutes(t.next.start)-timeMinutes(t.previous.end)});startGuide(t.route,t.id)}else openCourse(t.next)};
 if(!t.route){const arrival=document.createElement('button');arrival.className='ghost-link';arrival.textContent='도착';arrival.onclick=()=>{dismissed=t.id;try{localStorage.setItem(arrivalKey,dismissed)}catch{}renderTransfer()};target.firstElementChild.append(arrival)}
}
function renderHud(){
 const hud=$('#hud-status');if(!hud)return;
 let message='',status='';
 if(state.mode==='timetable'&&state.pair&&state.panel==='route'){
   const {a,b}=state.pair,t=currentTransfer;
   if(t&&a.id===t.previous.id&&b.id===t.next.id){
     const now=new Date(),seconds=Math.max(0,(timeMinutes(b.start)-koreaClock(now).minutes)*60-now.getUTCSeconds());
     message=(seconds>0?'수업까지 '+Math.floor(seconds/60)+'분 '+String(seconds%60).padStart(2,'0')+'초 · ':'')+t.message;status=t.status;
   }else{
     message=dayNames[b.day]+'요일 '+b.start+' 수업 · 이동 미리보기';
   }
 }else if(state.navigation){message='핀에서 핀으로 · '+(state.step+1)+' / '+state.navigation.steps.length+'단계'}
 hud.hidden=!message;hud.className='nav-status '+status;if(hud.textContent!==message)hud.textContent=message;
}
function perform(action){
 switch(action){
 case 'swap':setEndpoints(state.to,state.from);renderMap();break;
 case 'choices':openChoices();break;
 case 'select-pair':openPairs();break;
 case 'close':closeDialog();break;
 case 'go':startGuide(activeRoute());break;
 case 'details':selectPlace(state.to.id,state.to.room);break;
 case 'from-selected':case 'to-selected':choosePin(action==='from-selected'?'from':'to',state.selected,state.room);break;
 case 'prev':if(state.step>0)state.step--;renderMap();break;
 case 'next':if(state.step<state.navigation.steps.length-1)state.step++;renderMap();break;
 case 'arrive':finishGuide();break;
 case 'exit-guide':Object.assign(state,{navigation:null,transferId:null,step:0});renderMap();break;
 case 'share':openShare(state.from.id,state.to.id);break;
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const d=btn.dataset;
 if(d.navMode)switchMode(d.navMode);
 else if(d.preset){state.mode='pin';const [a,b]=d.preset.split(':');setEndpoints(point(a),point(b));renderMap()}
 else if(d.act)perform(d.act);
 else if(d.pick)openPicker(d.pick);
 else if(d.panel){state.panel=d.panel;state.navigation=null;state.pinTarget=null;renderMap()}
 else if(d.mode&&btn.closest('.view-toggle')&&campusMap){campusMap.setView(d.mode);all('.view-toggle [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))}
 else if(d.choice){state.chosen=d.choice;state.navigation=null;closeDialog();renderMap()}
 else if(d.day&&btn.closest('#day-picks')){state.day=Number(d.day);renderAgenda()}
});
$('#search-open').onclick=()=>openPicker('info');
document.addEventListener('keydown',e=>{if(campus&&!selectionCleanup&&state.view==='map'&&e.key==='/'&&!dlg.open&&!e.target.closest('input,textarea,select,[contenteditable=true]')){e.preventDefault();openPicker('info')}});
$('#zoom-in').onclick=()=>campusMap?.zoomBy(1.22);$('#zoom-out').onclick=()=>campusMap?.zoomBy(1/1.22);$('#fit-map').onclick=()=>state.navigation?campusMap?.reset():campusMap?.showOverview();
function showCampusSelection(){
 closeDialog();
 $('.topbar').hidden=true;$('#main').hidden=true;
 const panel=$('#campus-selection');panel.hidden=false;
 if(selectionCleanup)selectionCleanup();
 function enter(){
   selectionCleanup?.();selectionCleanup=null;panel.hidden=true;
   applyCampusTheme(campus);$('.topbar').hidden=false;$('#main').hidden=false;renderView();
 }
 selectionCleanup=mountCampusSelection(panel,{onSelect:selected=>{
   const url=new URL(location.href);
   url.searchParams.set('campus',selected.id);
   history.replaceState(null,'',url);
   if(selected.id!==campusId){location.reload();return}
   campus=selected;document.title='CampusWay · '+selected.university+' '+selected.name;enter();
 },onCancel:campus?enter:undefined});
 window.scrollTo(0,0);
}
$('#campus-info').onclick=showCampusSelection;

function sharedRow(r,idx){
 return '<button class="shared-row" data-record="'+idx+'"><span class="s-icon">'+icon('route')+'</span><div><strong>'+esc(nameOf(r.from))+' → '+esc(nameOf(r.to))+'</strong><span>'+esc(r.title||r.departure+' → '+r.arrival)+' · '+esc(timing(r))+'</span></div>'+icon('chevron-right')+'</button>';
}
function startSaved(r){
 state.mode='pin';setEndpoints(point(r.from),point(r.to));
 state.chosen=r.id||r.mode;startGuide(r);
}
function routeRecord(r){
 openDialog('<h2>'+esc(nameOf(r.from))+' → '+esc(nameOf(r.to))+'</h2><div class="recommended">'+icon('walk')+'학생 제보 · '+esc(timing(r))+'</div><p class="fine">'+(r.date?'측정일 '+esc(r.date)+' · ':'')+(r.days?.length?r.days.map(d=>dayNames[d]).join('·')+' ':'')+(r.opens?esc(r.opens)+'–'+esc(r.closes):'통행 시간 정보 미등록')+'</p><p class="explain">출발 · '+esc(r.departure)+'<br>도착 · '+esc(r.arrival)+'</p><ol class="guide-list gap-top">'+r.steps.map((s,i)=>'<li><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(s)+'</li>').join('')+'</ol>'+(r.warning?'<p class="fine">'+icon('info')+' '+esc(r.warning)+'</p>':'')+'<button id="use-saved" class="primary-btn" '+(!available(r)?'disabled':'')+'>'+icon('compass')+(available(r)?'길안내 시작':'현재 통행 가능 시간 외')+'</button>');
 $('#use-saved').onclick=()=>startSaved(r);
}
function renderShortcuts(){
 const {sharedFrom:from,sharedTo:to}=state;
 const records=state.routes.filter(r=>(!from||r.from===from)&&(!to||r.to===to)).sort(rankReports);
 $('#shortcuts-view').innerHTML=heading('CAMPUS SHORTCUTS','교내 지름길')+'<div class="sub-grid"><section class="sub-card"><h2>경로 검색</h2><div class="form-stack"><label>출발 건물<select class="form-control" id="shared-from"><option value="">전체 건물</option>'+options(from)+'</select></label><label>도착 지점<select class="form-control" id="shared-to"><option value="">전체 지점</option>'+options(to,true)+'</select></label></div></section><section class="sub-card"><div class="share-head"><h2>학생이 공유한 경로</h2><button class="secondary-btn" id="add-shortcut">'+icon('plus')+'지름길 등록</button></div><div class="rows">'+(state.apiError?'<p class="fine">새 제보를 불러오지 못했어요. <button id="retry-load" class="ghost-link">다시 시도</button></p>':'')+(records.length?records.map(sharedRow).join(''):'<div class="empty">이 구간에 등록된 학생 지름길이 없어요.</div>')+'</div></section></div>';
 $('#shared-from').onchange=e=>{state.sharedFrom=e.target.value;renderShortcuts()};$('#shared-to').onchange=e=>{state.sharedTo=e.target.value;renderShortcuts()};
 $('#add-shortcut').onclick=()=>openShare(from||campusInfo.origin,to||campusInfo.destination);all('[data-record]').forEach(b=>b.onclick=()=>routeRecord(records[b.dataset.record]));if($('#retry-load'))$('#retry-load').onclick=loadRoutes;
}
function openShare(from,to){
 const field=(label,name,attrs='')=>'<label>'+label+'<input class="form-control" name="'+name+'" '+attrs+'></label>';
 openDialog('<h2>지름길 등록</h2><form class="form-stack" id="share-form"><div class="form-grid"><label>출발 건물<select class="form-control" name="from">'+options(from)+'</select></label><label>도착 지점<select class="form-control" name="to">'+options(to,true)+'</select></label></div><div class="form-grid">'+field('출발 출입구','departure','maxlength="40" required placeholder="예: '+esc(nameOf(from))+' 앞 출입구"')+field('도착 출입구·방향','arrival','maxlength="40" required')+'</div><label>안내 단계 · 줄마다 한 단계씩<textarea class="form-control" name="steps" required placeholder="출입구를 나와 앞길을 따라 걷기&#10;갈림길에서 목적지 방향으로 이동하기"></textarea></label><div class="form-grid">'+field('걸어본 시간 (분)','minutes','type="number" min="1" max="120" required')+field('측정 날짜','date','type="date" required max="'+koreaClock().date+'" value="'+koreaClock().date+'"')+'</div>'+field('계단·언덕 등 주의사항 (선택)','warning','maxlength="200"')+'<details><summary class="fine">통행 가능 요일·시간 설정</summary><div class="flex-gap gap-top" style="flex-wrap:wrap">'+dayNames.slice(1).map((d,i)=>'<label><input type="checkbox" name="day" value="'+(i+1)+'">'+d+'</label>').join('')+'</div><div class="form-grid gap-top">'+field('시작 시각','opens','type="time"')+field('종료 시각','closes','type="time"')+'</div></details><div class="error-text" role="alert" id="share-error"></div><button class="primary-btn" type="submit">'+icon('route')+'공유하기</button></form>');
 const f=$('#share-form'),error=$('#share-error');const pinEditor=attachStepPinEditor(f,{buildings,roads,walkways,approximateEntries:campusId!=='mju-yongin',codeSuffix:campusId==='snu-gwanak'?'동':''});let id=crypto.randomUUID();
 function setArrival(){const stop=transitStops.find(p=>p.id===f.elements.to.value);f.elements.arrival.readOnly=!!stop;f.elements.arrival.value=stop?.direction||''}
 f.elements.to.onchange=setArrival;setArrival();
 f.addEventListener('input',()=>{id=crypto.randomUUID();error.textContent=''});
 f.onsubmit=async e=>{
 e.preventDefault();error.textContent='';const data=new FormData(f),body=Object.fromEntries(data);
 body.stepPoints=pinEditor.getPoints();body.id=id;body.campusId=campusId;body.minutes=Number(body.minutes);body.days=data.getAll('day').map(Number);delete body.day;
 body.steps=body.steps.split('\n').map(s=>s.trim()).filter(Boolean);
 if(body.from===body.to){error.textContent='출발 건물과 도착 건물을 다르게 선택해 주세요.';return}
 if(body.steps.length<2||body.steps.length>8||body.steps.some(s=>s.length>80)){error.textContent='단계는 2~8개, 각 80자 이내로 입력해 주세요.';return}
 if(Boolean(body.opens)!==Boolean(body.closes)){error.textContent='시작 시각과 종료 시각을 함께 입력해 주세요.';return}
 const submit=$('[type=submit]',f);submit.disabled=true;
 try{
 const response=await fetch(routesUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const saved=await response.json();if(!response.ok)throw Error(saved.error||'공유하지 못했어요. 다시 시도해 주세요.');
 state.routes=[...state.routes.filter(r=>r.id!==saved.route.id),saved.route];state.sharedFrom=body.from;state.sharedTo=body.to;state.apiError=false;
 if(state.view==='shortcuts')renderShortcuts();if(state.view==='map')renderMap();routeRecord(saved.route);toast('지름길을 공유했어요.');
 }catch(err){error.textContent=err instanceof TypeError?'공유하지 못했어요. 연결을 확인하고 다시 시도해 주세요.':err.message;submit.disabled=false}
 };
}
function renderTransit(){
 const from=state.transitFrom,found={};
 for(const type of ['bus','station']){
 const choices=transitStops.filter(s=>s.type===type).flatMap(stop=>{
 const route=resolveRoute(from,stop.id);
 return route?[{stop,route}]:[];
 });
 choices.sort((a,b)=>Number(a.route.kind==='standard')-Number(b.route.kind==='standard') || (a.route.etaMinutes??Infinity)-(b.route.etaMinutes??Infinity));
 found[type]=choices[0];
 }
 $('#transit-view').innerHTML=heading('CAMPUS TRANSIT','역·정류장')+'<div class="sub-grid"><section class="sub-card"><h2>하교 경로 찾기</h2><label class="field-label" for="transit-from">출발 건물</label><select class="form-control" id="transit-from">'+options(from)+'</select><p class="fine">학생 제보가 있는 하교 경로를 먼저 표시해요. 제보가 없으면 캠퍼스 도보 지도를 이용해요.</p><a class="ghost-link" href="'+transitSource+'" target="_blank" rel="noopener">학교 셔틀 안내 '+icon('external')+'</a></section><div class="rows">'+['bus','station'].map(type=>{
 const item=found[type],label=type==='bus'?'정류장':'지하철역';
 return '<section class="sub-card"><h2 class="flex-gap">'+icon(type==='bus'?'bus':'rail')+'가까운 '+label+'</h2>'+(item?'<button class="shared-row" data-transit="'+type+'"><div><strong>'+esc(item.stop.name)+'</strong><span>'+esc(item.stop.direction)+' · '+esc(item.route.sourceLabel)+'</span></div><em>'+esc(item.route.etaLabel)+'</em>'+icon('chevron-right')+'</button>':'<div class="empty">이 건물에서 등록된 '+label+' 경로가 없어요.</div><button class="ghost-link gap-top" data-add-transit="'+type+'" '+(transitStops.some(stop=>stop.type===type)?'':'hidden')+'>'+icon('plus')+' '+label+'까지 걸어본 길 등록</button>')+'</section>';
 }).join('')+'</div></div>';
 $('#transit-from').onchange=e=>{state.transitFrom=e.target.value;renderTransit()};all('[data-transit]').forEach(b=>b.onclick=()=>startSaved(found[b.dataset.transit].route));
 all('[data-add-transit]').forEach(btn=>btn.onclick=()=>openShare(from,transitStops.find(stop=>stop.type===btn.dataset.addTransit).id));
}
async function loadRoutes(){
 try{const res=await fetch(routesUrl,{cache:'no-store'});if(!res.ok)throw Error();const content=await res.json();if(!Array.isArray(content.routes))throw Error();state.routes=[...new Map([...seedRoutes,...content.routes.filter(r=>r.campusId===campusId)].map(r=>[r.id,r])).values()];state.apiError=content.communityAvailable===false}
 catch{state.apiError=true}
 if(!campus||selectionCleanup)return;
 if(state.view==='shortcuts')renderShortcuts();if(state.view==='transit')renderTransit();if(state.view==='map'&&!state.navigation)renderMap();
}
function renderView(){
 if(!campus||selectionCleanup)return;
 const key=location.hash.slice(1);state.view=['map','shortcuts','timetable','transit'].includes(key)?key:'map';
 if(timetableCleanup){timetableCleanup();timetableCleanup=null}
 for(const v of ['map','shortcuts','timetable','transit'])$('#'+v+'-view').hidden=state.view!==v;
 all('[data-nav]').forEach(a=>{a.classList.toggle('active',a.dataset.nav===state.view);if(a.dataset.nav===state.view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(state.view==='map'){
   if(state.mode==='timetable'&&!state.navigation)switchMode('timetable');else renderMap();
 }
 if(state.view==='timetable')timetableCleanup=mountTimetable($('#timetable-view'),{onNavigate:navigateToClass,onChange:()=>{state.pair=null;renderTransfer()},getNavigationRoute:resolveRoute});
 if(state.view==='transit')renderTransit();if(state.view==='shortcuts')renderShortcuts();
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',renderView);document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadRoutes()});
let lastDay=koreaClock().day;
setInterval(()=>{const today=koreaClock().day;if(lastDay!==today&&state.day===lastDay)state.day=today;lastDay=today;if(!document.hidden)loadRoutes();if(campus&&!selectionCleanup&&state.view==='map'){renderTransfer();renderAgenda()}},60000);
setInterval(()=>{if(!document.hidden&&campus&&!selectionCleanup&&state.view==='map'&&state.mode==='timetable'&&currentTransfer)renderHud()},1000);
if(campus){applyCampusTheme(campus);$('.topbar').hidden=false;$('#main').hidden=false;renderView()}else showCampusSelection();
loadRoutes();


