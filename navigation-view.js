import { icon } from './icons.js';

const escapeMarkup = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

function modeButton(key, symbol, title, hint) {
  return `<button type="button" class="nav-mode" data-nav-mode="${key}" aria-pressed="${key === 'pin'}">
    <span class="nav-mode-symbol">${icon(symbol)}</span>
    <span><strong>${title}</strong><small>${hint}</small></span>
    <span class="nav-mode-indicator">${icon('check')}</span>
  </button>`;
}

export function mapShell(campus, origin, destination) {
  return `<div class="page-head nav-heading">
    <div><div class="kicker"><span></span>${campus.english}</div><h1>캠퍼스 지름길 지도</h1></div>
    <button type="button" class="search-launch" id="search-open" aria-label="건물명 또는 강의실 코드로 바로 길찾기, 예시 ${campus.roomExample}">${icon('search')}<span class="nav-search-copy"><strong>강의실 코드로 바로 길찾기</strong><small>${campus.roomExample}</small></span><kbd>/</kbd></button>
  </div>
  <div id="transfer"></div>
  <section class="map-panel nav-stage" aria-label="${campus.name} 도보 길안내 지도">
    <div class="nav-map-space">
      <canvas id="campus-canvas" aria-label="${campus.university} ${campus.name} 건물과 도보 경로 조감도"></canvas>
      <div class="map-hud"><div class="layer-symbol">${icon('layers')}</div><div><div class="map-title">${campus.name}</div><div class="map-loc">${campus.location}</div></div></div>
      <div id="hud-status" class="nav-status" role="status"></div>
      <div class="view-toggle" aria-label="지도 시점"><button type="button" data-mode="3D" aria-pressed="true">${icon('cube')}3D</button><button type="button" data-mode="2D" aria-pressed="false">2D</button></div>
      <div class="map-tools"><button type="button" id="fit-map" aria-label="지도 원래 위치" title="지도 원래 위치">${icon('focus')}</button><div><button type="button" id="zoom-in" aria-label="지도 확대" title="지도 확대">${icon('plus')}</button><button type="button" id="zoom-out" aria-label="지도 축소" title="지도 축소">${icon('minus')}</button></div></div>
      <div class="legend"><span><b class="blue-dot"></b>출발</span><span><b class="lime-dot"></b>도착</span><span><b class="route-line"></b>이동 경로</span></div>
    </div>
    <div class="nav-sheet-wrap">
      <div class="panel-tabs nav-panel-tabs" aria-label="지도 정보"><button type="button" data-panel="route" aria-pressed="true">${icon('route')}길찾기</button><button type="button" data-panel="info" aria-pressed="false">${icon('building')}건물 정보</button></div>
      <section class="route-panel nav-sheet" aria-label="경로와 건물 정보"><div id="route-content"></div></section>
    </div>
  </section>
  <div class="nav-preferences">
    <div class="nav-modes" role="group" aria-label="안내 방법">
      ${modeButton('pin', 'pin', '지도에서 선택', '출발·도착 건물 직접 선택')}
      ${modeButton('timetable', 'calendar', '시간표로 안내', '내 수업 사이의 지름길')}
    </div>
    <div class="nav-presets" aria-label="빠른 경로 선택"><span>${icon('route')}바로 찾기</span><button type="button" data-preset="${campus.origin}:${campus.destination}">${escapeMarkup(origin)} <span aria-hidden="true">→</span> ${escapeMarkup(destination)}</button></div>
  </div>
  <section class="agenda"><div class="agenda-head"><div>${icon('calendar')}<h2 id="agenda-title">오늘의 수업</h2><span id="agenda-count"></span></div><a href="#timetable">전체 시간표${icon('chevron-right')}</a></div><div class="agenda-strip"><span id="agenda-date"></span><div id="day-picks" aria-label="수업 요일"></div></div><div id="agenda-cards"></div></section>`;
}

function endpoint(name, room, kind, mode) {
  const label = kind === 'from' ? '출발' : '도착';
  const action = mode === 'timetable' ? 'data-act="select-pair"' : `data-pick="${kind}"`;
  return `<button type="button" class="nav-endpoint nav-endpoint-${kind}" ${action} aria-label="${label}지 ${escapeMarkup(name)}, 변경">
    <small>${label}</small><strong>${escapeMarkup(name || '건물 선택')}</strong>${room ? `<span class="nav-room">${escapeMarkup(room)}</span>` : ''}
  </button>`;
}

function walkingTime(route) {
  if (!route) return '';
  const minutes = route.etaMinutes ?? route.minutes;
  if (!Number.isFinite(minutes) || minutes <= 0) return '<span class="nav-time-missing">예상 시간 정보 없음</span>';
  const measured = route.etaBasis === 'measured' || (!route.etaBasis && !route.estimated && Number.isFinite(route.minutes));
  const basis = route.etaBasisLabel || (measured ? '학생 실측 기준' : '지도 거리 기준');
  return `<span class="nav-duration" title="${escapeMarkup(basis)}">${icon('clock')}<span class="nav-time-copy"><small>예상 소요시간</small><span>약 <strong>${escapeMarkup(minutes)}</strong>분</span><small class="nav-time-basis">${escapeMarkup(basis)}</small></span></span>`;
}

export function summaryView({ from, to, route, mode = 'pin', choices = 0, fromRoom = '', toRoom = '', pairLabel = '', pinHint = '' }) {
  const standard = route?.kind === 'standard' || route?.estimated === true;
  const sameBuilding = Boolean(from && from === to);
  const context = mode === 'timetable'
    ? `<button type="button" class="nav-context nav-pair" data-act="select-pair">${icon('calendar')}${escapeMarkup(pairLabel || '이동할 수업 선택')}${icon('chevron-down')}</button>`
    : `<span class="nav-context">${escapeMarkup(pinHint || '지도에서 건물을 눌러 출발·도착지를 지정하세요.')}</span>`;
  const source = route?.sourceLabel || (route ? (standard ? '일반 도보 경로' : '학생 제보 지름길') : '경로 확인');
  const routeTitle = route?.title || (route?.departure && route?.arrival ? `${route.departure} → ${route.arrival}` : '');
  const routeActions = route
    ? `<button type="button" class="nav-primary" data-act="go">${icon('compass')}길안내 시작</button>`
    : sameBuilding ? `<button type="button" class="nav-primary" data-act="details">${icon('door')}건물 정보 보기</button>` : `<button type="button" class="nav-primary" data-act="share">${icon('plus')}지름길 등록</button>`;
  return `<div class="nav-summary">
    <div class="nav-summary-details">
      <div class="nav-summary-top"><span class="nav-source ${standard ? 'nav-standard' : ''}">${icon(standard ? 'map' : 'route')}${escapeMarkup(source)}</span>${context}</div>
      <div class="nav-endpoints">${endpoint(from, fromRoom, 'from', mode)}<span class="nav-join" aria-hidden="true">${icon('arrow')}</span>${endpoint(to, toRoom, 'to', mode)}</div>
      ${routeTitle ? `<p class="nav-route-name">${escapeMarkup(routeTitle)}</p>` : ''}
      ${!route ? `<p class="nav-route-name">${sameBuilding ? '같은 건물이에요. 목적지의 층과 호수를 확인하세요.' : '이 구간은 아직 도보 경로 정보가 없어요.'}</p>` : ''}
    </div>
    <div class="nav-summary-actions">
      ${walkingTime(route)}
      ${routeActions}
      ${standard ? `<button type="button" class="nav-link" data-act="share">${icon('plus')}지름길 제보</button>` : route ? `<button type="button" class="nav-link" data-act="choices">제보 경로 보기${choices > 1 ? ` · ${Number(choices)}개` : ''}${icon('chevron-right')}</button>` : ''}
    </div>
  </div>`;
}

export function guideView({ title, instruction = '', index = 0, total = 1, route, minutes, source = '학생 제보 지름길', from = '', to = '', warning = '', roomLabel = '' }) {
  const step = Math.max(1, Math.min(index + 1, total));
  const finalStep = step >= total;
  const standard = route?.kind === 'standard' || route?.estimated === true;
  const location = from && to ? `${from} → ${to}` : '';
  const notes = [warning, finalStep && roomLabel].filter(Boolean);
  return `<section class="nav-guide" aria-label="진행 중인 길안내">
    <div class="nav-guide-top"><span class="nav-source ${standard ? 'nav-standard' : ''}">${icon(standard ? 'map' : 'route')}${escapeMarkup(route?.sourceLabel || source)}</span>${walkingTime(route || {minutes})}<span class="nav-guide-location">${escapeMarkup(location)}</span><button type="button" class="nav-link" data-act="exit-guide">안내 종료</button></div>
    <div class="nav-guide-main"><span class="nav-turn-symbol">${icon(finalStep ? 'flag' : 'compass')}</span><div class="nav-instruction" aria-live="polite" aria-atomic="true"><small>${step} / ${total}단계</small><h2>${escapeMarkup(title)}</h2>${instruction ? `<p>${escapeMarkup(instruction)}</p>` : ''}</div>
      <div class="nav-guide-actions"><button type="button" class="nav-previous" data-act="prev"${step === 1 ? ' disabled' : ''}>이전</button><button type="button" class="nav-primary" data-act="${finalStep ? 'arrive' : 'next'}">${finalStep ? `${icon('check')}도착 완료` : `다음 단계${icon('arrow')}`}</button></div>
    </div>
    ${notes.length ? `<p class="nav-guide-note">${icon('info')}${notes.map(escapeMarkup).join(' · ')}</p>` : ''}
    <progress class="nav-progress" value="${step}" max="${Math.max(1, total)}" aria-label="안내 진행"></progress>
  </section>`;
}

export function setGuideChrome(active, mode = 'pin') {
  const map = document.querySelector('#map-view');
  if (!map) return;
  map.classList.toggle('nav-guiding', Boolean(active));
  map.querySelectorAll('[data-nav-mode]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.navMode === mode));
  });
  const presets = map.querySelector('.nav-presets');
  if (presets) presets.hidden = mode !== 'pin';
}
