import { campusId, campusInfo, buildings, courses as initialCourses, parseRoom } from './active-campus.js';
import { readCapture } from './capture.js';
import { ericaRoomParts } from './erica-rooms.js';
import { snuRoomParts } from './snu-rooms.js';
import { createCampusMap } from './campus-map.js';

const timetableKeys = {
  'snu-gwanak':'snu.gwanak.timetable.v1',
  'hy-erica':'hanyang.erica.timetable.v1',
  'mju-yongin':'mju.nature.timetable.v1'
};
const storageKey = timetableKeys[campusId];
const roomExample = campusInfo.roomExample.split(' · ')[0];
const days = ['', '월', '화', '수', '목', '금', '토', '일'];
const palette = ['#ca796a', '#cca758', '#92a95f', '#68afa1', '#7293cc', '#d3965c', '#8672b9', '#69aa77'];
const icons = {
  add: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 15V3m-4 4 4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  grid: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M9 9v12M15 9v12M8 2v4m8-4v4"/>',
  rows: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="m14.5 5.5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  trash: '<path d="M4 7h16M8 7V4h8v3m2 0-1 14H7L6 7m4 4v6m4-6v6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  nav: '<path d="m20 4-7 17-2-8-8-2 17-7Z"/>'
};
const icon = (name) => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const timeString = (value) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
const validTime = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const cleanColor = (value) => /^#[0-9a-f]{6}$/i.test(value) ? value : palette[4];
const localDay = () => days.indexOf(new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul',weekday:'short'}).format(new Date()));
const sorted = (rows) => [...rows].sort((a,b) => a.day - b.day || a.start.localeCompare(b.start));
const newId = () => globalThis.crypto?.randomUUID?.() || `class-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const getBuilding = id => buildings.find(it => it.id === id);
const locationText = row => {
  const matched = parseRoom(row.room);
  return matched?.label || [getBuilding(row.buildingId)?.name, row.room].filter(Boolean).join(' ');
};

export function getTimetable() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(data)) return sorted(data.filter(r => typeof r?.id === 'string' && typeof r.name === 'string' && r.day >= 1 && r.day <= 7 && validTime(r.start) && validTime(r.end) && r.start < r.end));
  } catch {}
  return sorted(initialCourses.map(r => ({ ...r })));
}

function errorsFor(row, others) {
  const errors = {};
  if (!row.name.trim() || row.name.trim().length > 60) errors.name = '과목명을 1~60자로 입력해 주세요.';
  if (!(row.day >= 1 && row.day <= 7)) errors.day = '요일을 선택해 주세요.';
  if (!validTime(row.start)) errors.start = '시작 시각을 입력해 주세요.';
  if (!validTime(row.end) || row.end <= row.start) errors.end = '종료 시각은 시작 시각보다 늦어야 해요.';
  if (!errors.start && !errors.end && others.some(other => other.id !== row.id && row.day === other.day && row.start < other.end && row.end > other.start)) errors.start = '같은 요일에 겹치는 수업이 있어요.';
  if (!getBuilding(row.buildingId)) errors.buildingId = '건물을 목록에서 선택해 주세요.';
  if (!row.room.trim() || row.room.trim().length > 20) errors.room = '강의실을 1~20자로 입력해 주세요.';
  const parsed = parseRoom(row.room);
  if (!parsed && ((campusId === 'snu-gwanak' && snuRoomParts(row.room)) ||
      (campusId === 'hy-erica' && ericaRoomParts(row.room)))) errors.room = '지도에 등록된 건물 번호를 확인해 주세요.';
  if (parsed && row.buildingId && parsed.buildingId !== row.buildingId) errors.buildingId = `이 강의실 코드는 ${parsed.building.name}에 해당해요.`;
  return errors;
}

function fieldHtml(row) {
  const option = (v, t, current) => `<option value="${escapeHtml(v)}" ${v === current ? 'selected' : ''}>${escapeHtml(t)}</option>`;
  const wrap = (key, label, html, wide = false) => `<label class="tt-field ${wide ? 'tt-wide' : ''}"><span>${label}</span>${html}<small data-error="${key}"></small></label>`;
  return `<div class="tt-fields">
    ${wrap('name','과목명',`<input name="name" type="text" maxlength="60" value="${escapeHtml(row.name)}" placeholder="과목명을 입력하세요" required>`,true)}
    ${wrap('day','수업 요일',`<select name="day">${days.slice(1).map((d,i) => option(i+1,d+'요일',row.day)).join('')}</select>`,true)}
    ${wrap('start','시작 시각',`<input name="start" type="time" value="${escapeHtml(row.start)}" required>`)}
    ${wrap('end','종료 시각',`<input name="end" type="time" value="${escapeHtml(row.end)}" required>`)}
    ${wrap('room','강의실',`<input name="room" type="text" maxlength="20" placeholder="예) ${roomExample}" value="${escapeHtml(row.room)}" required autocomplete="off">`)}
    ${wrap('buildingId','건물',`<select name="buildingId"><option value="">건물 선택</option>${buildings.map(b => option(b.id,campusId !== 'mju-yongin' ? b.code+' · '+b.name : b.name,row.buildingId)).join('')}</select>`)}
    <p class="tt-room-hint tt-wide"></p>
  </div>`;
}
function rowFromForm(form, base) {
  const roomText = form.elements.room.value.trim();
  const known = parseRoom(roomText);
  return {...base, name:form.elements.name.value.trim(),day:Number(form.elements.day.value),start:form.elements.start.value,end:form.elements.end.value,room:known?.code || roomText,buildingId:form.elements.buildingId.value};
}
function connectFields(form) {
  const matchRoom = (setBuilding) => {
    const match = parseRoom(form.elements.room.value.trim());
    if (match && setBuilding) form.elements.buildingId.value = match.buildingId;
    form.querySelector('.tt-room-hint').textContent = match?.label || '';
  };
  form.elements.room.addEventListener('input', () => matchRoom(true));
  matchRoom(false);
  form.addEventListener('input', e => {
    if (!e.target.name) return;
    e.target.removeAttribute('aria-invalid');
    const msg = form.querySelector(`[data-error="${e.target.name}"]`);
    if (msg) msg.textContent = '';
  });
}
function showErrors(form, errors) {
  form.querySelectorAll('[data-error]').forEach(node => {
    const key = node.dataset.error;
    node.textContent = errors[key] || '';
    form.elements[key]?.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
  });
  return Object.keys(errors).length === 0;
}

function weekHtml(rows, visibleDays) {
  const firstHour = Math.min(9,...rows.map(r => Math.floor(toMinutes(r.start) / 60)));
  const lastHour = Math.max(17,...rows.map(r => Math.ceil(toMinutes(r.end) / 60)));
  const span = (lastHour - firstHour) * 60;
  const hourLabels = Array.from({length:lastHour-firstHour}, (_,i) => `<span style="top:${i*6000/span}%">${String(firstHour+i).padStart(2,'0')}</span>`).join('');
  return `<div class="tt-grid-scroll"><div class="tt-gridbox" style="--tt-days:${visibleDays.length};--tt-hours:${lastHour-firstHour}">
    <div class="tt-weekhead"><span class="tt-timeicon">${icon('clock')}</span>${visibleDays.map(d => `<span>${days[d]}<i>요일</i></span>`).join('')}</div>
    <div class="tt-weekbody"><div class="tt-times">${hourLabels}</div>${visibleDays.map(d => `<div class="tt-daycol">${rows.filter(r => r.day === d).map(r => {
      const top = (toMinutes(r.start)-firstHour*60)/span*100, height = (toMinutes(r.end)-toMinutes(r.start))/span*100;
      return `<button type="button" class="tt-event" style="--event-color:${cleanColor(r.color)};top:${top}%;height:calc(${height}% - 3px)" data-class="${escapeHtml(r.id)}" aria-label="${escapeHtml(r.name)} ${days[d]}요일 ${r.start}~${r.end} ${escapeHtml(locationText(r))}"><strong>${escapeHtml(r.name)}</strong><small>${escapeHtml(r.room)}</small><em>${r.start}–${r.end}</em></button>`;
    }).join('')}</div>`).join('')}</div></div></div>`;
}
function dayList(rows, showEmpty = true) {
  if (!rows.length) return showEmpty ? `<div class="tt-empty">${icon('book')}<p>등록된 수업이 없어요.</p></div>` : '';
  return `<div class="tt-list">${rows.map(r => `<button type="button" data-class="${escapeHtml(r.id)}" class="tt-classline" style="--event-color:${cleanColor(r.color)}"><span class="tt-linedot"></span><span><small>${r.start} – ${r.end}</small><strong>${escapeHtml(r.name)}</strong><em>${escapeHtml(locationText(r))} · ${escapeHtml(r.room)}</em></span></button>`).join('')}</div>`;
}

export function mountTimetable(container, {onNavigate, onChange, getNavigationRoute} = {}) {
  let rows = getTimetable(), selectedDay = Math.max(1,localDay()), mode = 'grid', dialog = null, alive = true, activeImport = null;
  let previewMap = null;
  const view = document.createElement('section');
  view.className = 'tt-view';
  container.replaceChildren(view);

  function render() {
    previewMap?.destroy();
    previewMap = null;
    const visibleDays = [1,2,3,4,5,...[6,7].filter(d => rows.some(r => r.day===d) || selectedDay === d)];
    const daily = rows.filter(r => r.day === selectedDay);
    view.innerHTML = `<div class="tt-pagehead"><div><div class="tt-term">${campusId === 'mju-yongin' ? '2026년 2학기' : escapeHtml(campusInfo.university+' '+campusInfo.name)}</div><h1>내 시간표</h1></div>
      <div class="tt-head-actions"><button class="tt-btn" type="button" data-action="import">${icon('upload')}캡처 가져오기</button><button class="tt-btn tt-primary" type="button" data-action="add">${icon('add')}수업 추가</button></div></div>
      <div class="tt-columns"><div class="tt-card tt-schedule"><div class="tt-cardhead"><div><h2>주간 시간표</h2><p>${new Set(rows.map(r=>r.name)).size}과목 · 주 ${rows.length}회 수업</p></div>
      ${rows.length ? `<div class="tt-mode" aria-label="시간표 보기 방식"><button type="button" aria-label="주간 격자" aria-pressed="${mode==='grid'}" data-mode="grid">${icon('grid')}</button><button type="button" aria-label="목록" aria-pressed="${mode==='list'}" data-mode="list">${icon('rows')}</button></div>` : ''}</div>
      ${!rows.length ? `<div class="tt-empty tt-first-class">${icon('book')}<h3>첫 수업을 등록하세요</h3><p>수업을 추가하거나 에타 시간표 캡처를 가져오면 다음 강의실까지의 경로를 볼 수 있어요.</p><button type="button" class="tt-btn tt-primary" data-action="add">${icon('add')}수업 추가</button></div>` : mode === 'grid' ? weekHtml(rows,visibleDays) : `<div class="tt-alllist">${visibleDays.map(d=>`<h3>${days[d]}요일</h3>${dayList(rows.filter(r=>r.day===d))}`).join('')}</div>`}
      </div><div class="tt-daypanels"><aside class="tt-card tt-daily"><div class="tt-cardhead"><h2>요일별 수업</h2></div><div class="tt-days">${[1,2,3,4,5,6,7].map(d=>`<button aria-label="${days[d]}요일" aria-pressed="${selectedDay===d}" type="button" data-day="${d}">${days[d]}</button>`).join('')}</div>
      <div class="tt-dailyhead"><strong>${days[selectedDay]}요일</strong><span>${daily.length}개 수업</span></div>${dayList(daily)}</aside>
      <section class="tt-card tt-mapcard" aria-label="수업 건물 지도" hidden></section></div></div>
      <footer class="tt-footer"><span>시간표는 이 브라우저에 캠퍼스별로 저장돼요.</span>${rows.length ? `<button type="button" data-action="clear">${icon('trash')}시간표 삭제</button>` : ''}</footer><div class="tt-notice" role="status"></div>`;
    renderClassMap(daily);
  }
  function renderClassMap(daily) {
    const card = view.querySelector('.tt-mapcard');
    const idOf = row => parseRoom(row.room)?.buildingId || row.buildingId;
    const places = new Map(daily.map(row => [idOf(row),getBuilding(idOf(row))]).filter(([,place]) => place));
    if (!places.size) return;
    const pairs = daily.slice(1).map((to,i) => ({from:daily[i],to})).filter(({from,to}) =>
      from.end <= to.start && places.has(idOf(from)) && places.has(idOf(to)) && idOf(from) !== idOf(to));
    card.hidden = false;
    card.innerHTML = `<div class="tt-cardhead"><h2>수업 건물 지도</h2><span>${days[selectedDay]}요일</span></div>
      <canvas aria-label="${days[selectedDay]}요일 수업 건물의 조감도"></canvas>
      <div class="tt-places" aria-label="지도에서 수업 건물 선택">${[...places.values()].map(place =>
        `<button type="button" data-place="${escapeHtml(place.id)}" aria-pressed="false">${escapeHtml(place.name)}</button>`).join('')}</div>
      ${pairs.length ? `<label class="tt-pair-label">수업 간 이동<select aria-label="연달아 듣는 수업 선택">
        ${pairs.map(({from,to},i) => `<option value="${i}">${escapeHtml(from.name)} → ${escapeHtml(to.name)}</option>`).join('')}
      </select></label>` : ''}<p class="tt-map-caption" aria-live="polite"></p>
      ${pairs.length ? `<button type="button" class="tt-btn tt-primary tt-map-navigate">${icon('nav')}이 수업 경로 열기</button>` : ''}`;
    const caption = card.querySelector('.tt-map-caption'), pairSelect = card.querySelector('select');
    const navigate = card.querySelector('.tt-map-navigate');
    const chips = [...card.querySelectorAll('button[data-place]')];
    function showPlace(id) {
      if (!places.has(id)) return;
      previewMap.clearRoute();
      previewMap.select(id);
      for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.place === id));
      caption.textContent = daily.filter(row => idOf(row) === id).map(row => row.start+' '+row.name+' · '+row.room).join(' / ');
      if (pairSelect) { pairSelect.selectedIndex = -1; navigate.hidden = true; }
    }
    function showPair() {
      const pair = pairs[pairSelect.selectedIndex];
      if (!pair) return;
      const from = idOf(pair.from), to = idOf(pair.to);
      const candidate = getNavigationRoute?.(from,to);
      const route = candidate?.from === from && candidate?.to === to ? candidate : null;
      previewMap.setRoute(from,to,route?.points ?? [],route?.stepPoints ?? [],route?.geometrySource);
      for (const chip of chips) chip.setAttribute('aria-pressed', String([from,to].includes(chip.dataset.place)));
      const gap = toMinutes(pair.to.start) - toMinutes(pair.from.end);
      const timing = route?.etaMinutes > 0 ? ' · '+route.etaLabel+' · '+(gap >= route.etaMinutes
        ? '건물 입구 도착 후 '+(gap-route.etaMinutes)+'분 여유' : '쉬는 시간보다 '+(route.etaMinutes-gap)+'분 더 걸려요') : '';
      caption.textContent = pair.from.end+' '+locationText(pair.from)+' → '+pair.to.start+' '+locationText(pair.to)+
        (route ? ' · '+route.sourceLabel+timing : ' · 연결된 보행 경로가 없어요.');
      navigate.hidden = !route;
      navigate.onclick = () => onNavigate?.(pair.to);
    }
    previewMap = createCampusMap(card.querySelector('canvas'), {selected:places.keys().next().value, onSelect:showPlace});
    previewMap.setLabels(false);
    for (const chip of chips) chip.onclick = () => showPlace(chip.dataset.place);
    if (pairSelect) { pairSelect.onchange = showPair; showPair(); }
    else showPlace(places.keys().next().value);
  }
  function closeDialog() {
    activeImport?.abort();
    activeImport = null;
    if (dialog) {
      dialog.close();
      dialog.remove();
      dialog = null;
    }
  }
  function makeDialog(title, contents, className='') {
    closeDialog();
    dialog = document.createElement('dialog');
    dialog.className = 'tt-dialog ' + className;
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `<div class="tt-dialoghead"><h2>${escapeHtml(title)}</h2><button type="button" data-action="close" class="tt-x" aria-label="닫기">${icon('close')}</button></div><div class="tt-dialogbody">${contents}</div>`;
    dialog.querySelector('[data-action=close]').addEventListener('click', closeDialog);
    dialog.addEventListener('cancel',e=>{e.preventDefault(); closeDialog()});
    dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog()}});
    view.append(dialog);
    dialog.showModal();
    return dialog;
  }
  function persist(next, feedback) {
    const updated = sorted(next);
    try { localStorage.setItem(storageKey,JSON.stringify(updated)); }
    catch {
      const msg = dialog?.querySelector('.tt-save-error') || view.querySelector('.tt-notice');
      if(msg) msg.textContent='브라우저에 저장하지 못했어요. 저장 공간을 확인하고 다시 시도해 주세요.';
      return false;
    }
    closeDialog();
    rows = updated;
    render();
    view.querySelector('.tt-notice').textContent = feedback;
    onChange?.(getTimetable());
    return true;
  }
  function showDetail(row) {
    const d = makeDialog(row.name,`<div class="tt-detail-color" style="--event-color:${cleanColor(row.color)}"></div>
      <div class="tt-detail-row">${icon('clock')}<span>수업 시간<strong>${days[row.day]}요일 · ${row.start} – ${row.end}</strong></span></div>
      <div class="tt-detail-row">${icon('pin')}<span>강의실<strong>${escapeHtml(locationText(row))}</strong><small>${escapeHtml(row.room)}</small></span></div>
      <div class="tt-dialogactions"><button class="tt-btn" type="button" data-change>${icon('edit')}수업 수정</button><button class="tt-btn tt-primary" type="button" data-navigate>${icon('nav')}강의실 길찾기</button></div>`);
    d.querySelector('[data-change]').onclick = ()=>showEditor(row);
    d.querySelector('[data-navigate]').onclick = ()=>{closeDialog();onNavigate?.(row)};
  }
  function showEditor(existing) {
    const base = existing || {id:newId(),name:'',day:selectedDay,start:'09:00',end:'09:50',room:'',buildingId:'',color:palette[rows.length % palette.length]};
    const d = makeDialog(existing ? '수업 수정' : '수업 추가',`<form novalidate>${fieldHtml(base)}
      <p class="tt-save-error" role="alert"></p><div class="tt-dialogactions">${existing ? '<button type="button" class="tt-textdanger" data-remove>수업 삭제</button>' : ''}<button class="tt-btn tt-primary" type="submit">${icon('check')}저장</button></div></form>`);
    const form=d.querySelector('form');
    connectFields(form);
    form.onsubmit = e => {
      e.preventDefault();
      const candidate = rowFromForm(form,base), current = getTimetable();
      if(!showErrors(form,errorsFor(candidate,current))){form.querySelector('[aria-invalid="true"]')?.focus();return}
      selectedDay=candidate.day;
      persist([...current.filter(r=>r.id !== candidate.id),candidate],'수업을 저장했어요.');
    };
    if(existing) d.querySelector('[data-remove]').onclick = ()=>confirmRemoval(existing);
  }
  function confirmRemoval(row) {
    const d = makeDialog(row?'이 수업을 삭제할까요?':'시간표를 삭제할까요?',`<p class="tt-message">${row?escapeHtml(row.name)+' · '+days[row.day]+'요일의 수업을 삭제해요.':'이 캠퍼스에 저장한 모든 수업을 삭제해요.'}</p><p class="tt-save-error" role="alert"></p><div class="tt-dialogactions"><button type="button" class="tt-btn" data-cancel>취소</button><button type="button" class="tt-btn tt-danger" data-remove>삭제</button></div>`);
    d.querySelector('[data-cancel]').onclick=closeDialog;
    d.querySelector('[data-remove]').onclick=()=>persist(row?getTimetable().filter(r=>r.id!==row.id):[],'삭제했어요.');
  }
  function openImport() {
    const d = makeDialog('에타 캡처 가져오기',`<label class="tt-file"><span class="tt-fileicon">${icon('upload')}</span><strong>시간표 캡처 선택</strong><span>PNG 또는 JPG · 최대 10 MB</span><input type="file" accept="image/png,image/jpeg"></label><p class="tt-message">이미지는 이 기기에서 읽어요. 인식한 수업을 확인한 뒤 저장할 수 있어요.</p><p class="tt-importstatus" role="status"></p><div class="tt-dialogactions"><button type="button" class="tt-btn" data-manual>직접 입력</button></div>`);
    d.querySelector('[data-manual]').onclick=()=>showEditor(null);
    d.querySelector('input').onchange=async e=>{
      const file=e.target.files[0], status=d.querySelector('.tt-importstatus');
      if(!file) return;
      if(!['image/png','image/jpeg'].includes(file.type) || file.size>10*1024*1024){status.textContent='PNG 또는 JPG 파일을 10 MB 이하로 올려 주세요.';return}
      activeImport?.abort();
      const job=new AbortController(); activeImport=job;
      status.textContent='캡처에서 수업을 찾고 있어요…';
      try {
        const found = await readCapture(file, progress=>{if(alive&&!job.signal.aborted)status.textContent=progress},job.signal);
        if(!job.signal.aborted && alive && dialog===d){if(found.length)reviewImport(found);else status.textContent='시간표를 읽지 못했어요. 직접 입력할 수 있어요.';}
      } catch {if(alive&&!job.signal.aborted&&dialog===d)status.textContent='시간표를 읽지 못했어요. 직접 입력하거나 다른 캡처를 선택해 주세요.'}
      if(dialog===d)e.target.value='';
    };
  }
  function reviewImport(found) {
    const d = makeDialog('가져온 수업 확인',`<p class="tt-message">요일·시각·강의실을 확인해 주세요. 저장하면 선택한 수업으로 시간표를 교체해요.</p><div class="tt-review">${found.map((r,i)=>`<details><summary><input aria-label="${escapeHtml(r.name || '수업')} 포함" type="checkbox" checked data-include="${i}"><span>${escapeHtml(r.name||'과목명 확인')}<small>${days[r.day]} · ${r.start}–${r.end} · ${escapeHtml(r.room)}</small></span></summary><form novalidate>${fieldHtml(r)}</form></details>`).join('')}</div><p role="alert" class="tt-save-error"></p><div class="tt-dialogactions"><button type="button" class="tt-btn" data-cancel>취소</button><button type="button" class="tt-btn tt-primary" data-save>시간표 저장</button></div>`);
    const forms=[...d.querySelectorAll('form')];
    forms.forEach((f,i)=>{connectFields(f); f.onsubmit=e=>e.preventDefault(); f.oninput=()=>{
      const r=rowFromForm(f,found[i]);
      f.closest('details').querySelector('summary span').innerHTML=`${escapeHtml(r.name||'과목명 확인')}<small>${days[r.day]} · ${r.start}–${r.end} · ${escapeHtml(r.room)}</small>`;
    }});
    d.querySelector('[data-cancel]').onclick=closeDialog;
    d.querySelector('[data-save]').onclick=()=>{
      const selected=forms.map((form,i)=>({form,id:i,row:rowFromForm(form,found[i])})).filter(x=>d.querySelector(`[data-include="${x.id}"]`).checked);
      if(!selected.length){d.querySelector('.tt-save-error').textContent='저장할 수업을 한 개 이상 선택해 주세요.';return}
      const imported=selected.map(x=>x.row);
      for(const {form,row} of selected) {
        if(!showErrors(form, errorsFor(row,imported))){form.closest('details').open=true;form.querySelector('[aria-invalid=true]')?.focus();return}
      }
      persist(imported,'확인한 시간표를 저장했어요.');
    };
  }
  view.addEventListener('click', e=>{
    if(e.target.closest('dialog')) return;
    const button=e.target.closest('button');
    if(!button) return;
    if(button.dataset.class){const row=rows.find(r=>r.id===button.dataset.class); if(row)showDetail(row);return}
    if(button.dataset.mode){mode=button.dataset.mode;render();return}
    if(button.dataset.day){selectedDay=Number(button.dataset.day);render();return}
    if(button.dataset.action==='add')showEditor(null);
    if(button.dataset.action==='import')openImport();
    if(button.dataset.action==='clear')confirmRemoval(null);
  });
  function storageUpdate(e){if(e.key===storageKey){rows=getTimetable();if(!dialog)render();onChange?.(rows)}}
  window.addEventListener('storage',storageUpdate);
  render();
  return ()=>{alive=false;closeDialog();previewMap?.destroy();window.removeEventListener('storage',storageUpdate);view.remove()};
}
