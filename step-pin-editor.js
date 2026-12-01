// This editor uses the same plan coordinates as the 3D map. A pin belongs to
// the text of one step, so moving or removing a line cannot silently reassign it.
export function attachStepPinEditor(form, { buildings, roads, walkways, approximateEntries = false, codeSuffix = '' }) {
  const input = form.elements.steps;
  const panel = document.createElement('details');
  panel.innerHTML = '<summary class="fine">단계별 지도 위치 표시 (선택)</summary>' +
    '<div class="form-stack gap-top"><label>위치를 표시할 단계<select class="form-control" data-step></select></label>' +
    '<label>지도 범위<select class="form-control" data-view><option value="route">출발·도착 주변</option><option value="campus">캠퍼스 전체</option></select></label>' +
    '<canvas width="720" height="440" tabindex="0" aria-label="단계 위치 선택 지도"></canvas>' +
    '<p class="fine">지도를 눌러 위치를 찍으세요. 키보드는 방향키로 이동하고 Enter로 표시해요.</p>' +
    '<label>'+ (approximateEntries ? '건물 주변에서 선택' : '건물 입구에서 선택') +'<select data-building class="form-control"></select></label>' +
    '<div class="flex-gap"><button type="button" class="secondary-btn" data-place>'+ (approximateEntries ? '건물 주변 보행로에 핀 두기' : '입구에 핀 두기') +'</button>' +
    '<button type="button" class="ghost-link" data-clear>이 단계 핀 삭제</button></div>' +
    '<p class="fine" data-status aria-live="polite"></p></div>';
  input.closest('label').after(panel);
  const within = selector => panel.querySelector(selector);
  const stepSelect = within('[data-step]'), buildingSelect = within('[data-building]');
  const viewSelect = within('[data-view]'), status = within('[data-status]');
  const canvas = within('canvas'), ctx = canvas.getContext('2d');
  canvas.style.cssText = 'display:block;width:100%;height:auto;border-radius:12px;cursor:crosshair;background:#111f32';
  const width = canvas.width, height = canvas.height;
  const byId = new Map(buildings.map(place => [place.id, place]));
  for (const place of buildings.filter(b => Array.isArray(b.entry))) {
    buildingSelect.add(new Option(approximateEntries ? place.name+' · '+place.code+codeSuffix : place.name, place.id));
  }
  let rows = [], center = [640,558], scale = 1, cursor = null, keyboard = false;
  const active = () => rows[stepSelect.selectedIndex];
  const screen = ([x,y]) => [(x - center[0])*scale + width/2, (y - center[1])*scale + height/2];
  const plan = (x,y) => [
    Math.min(1280, Math.max(0, Math.round(center[0] + (x-width/2)/scale))),
    Math.min(1116, Math.max(0, Math.round(center[1] + (y-height/2)/scale))),
  ];
  function layout() {
    const endpoints = [form.elements.from.value,form.elements.to.value].map(id => byId.get(id)).filter(Boolean);
    const points = viewSelect.value === 'campus' || !endpoints.length ? [[0,0],[1280,1116]] :
      endpoints.map(place => [place.x,place.y]).concat(rows.flatMap(row => row.point ? [row.point] : []));
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    center = [(left+right)/2,(top+bottom)/2];
    scale = Math.min((width-64)/Math.max(180,right-left+52),(height-46)/Math.max(140,bottom-top+52));
    cursor = active()?.point ?? endpoints[0]?.entry ?? center;
  }
  function drawLines(lines, color, weight) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.beginPath();
    for (const line of lines) {
      line.forEach((point,i) => {
        const [x,y] = screen(point);
        if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
    }
    ctx.stroke();
  }
  function draw() {
    if (!panel.open || !ctx) return;
    ctx.fillStyle = '#111f32';
    ctx.fillRect(0,0,width,height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawLines(roads,'#445772',Math.max(3, scale*6));
    drawLines(walkways,'#6b8297',Math.max(1.5, scale*2.3));
    ctx.font = '16px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const place of buildings) {
      const [x,y] = screen([place.x,place.y]);
      const end = place.id === form.elements.from.value || place.id === form.elements.to.value;
      ctx.fillStyle = end ? '#92b7ff' : '#688bb2';
      ctx.fillRect(x-4,y-4,8,8);
      if (scale < .6 && !end) continue;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#111f32';
      ctx.strokeText(place.name,x,y-14);
      ctx.fillStyle = end ? '#e4edff' : '#c1cddb';
      ctx.fillText(place.name,x,y-14);
    }
    rows.forEach(({point},i) => {
      if (!point) return;
      const [x,y] = screen(point);
      ctx.fillStyle = i === stepSelect.selectedIndex ? '#d4ff85' : '#abc3ef';
      ctx.beginPath(); ctx.arc(x,y,12,0,2*Math.PI); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#24364b'; ctx.stroke();
      ctx.fillStyle = '#142037'; ctx.fillText(String(i+1),x,y);
    });
    if (keyboard && cursor) {
      const [x,y] = screen(cursor);
      ctx.beginPath(); ctx.moveTo(x-12,y); ctx.lineTo(x+12,y); ctx.moveTo(x,y-12); ctx.lineTo(x,y+12);
      ctx.lineWidth = 2; ctx.strokeStyle = '#ffcc66'; ctx.stroke();
    }
  }
  function update() {
    status.textContent = !rows.length ? '먼저 안내 단계를 한 줄씩 입력해 주세요.' :
      (stepSelect.selectedIndex+1)+'단계 · '+(active()?.point ? '위치 핀 표시됨' : '위치 핀 없음');
    within('[data-place]').disabled = !active();
    within('[data-clear]').disabled = !active()?.point;
    draw();
  }
  function refreshSteps() {
    const previousText = active()?.text;
    const previous = rows.slice();
    rows = input.value.split('\n').map(text => text.trim()).filter(Boolean).slice(0,8).map(text => {
      const match = previous.findIndex(row => row.text === text);
      return match < 0 ? { text, point:null } : previous.splice(match,1)[0];
    });
    stepSelect.replaceChildren(...rows.map((row,i) => new Option((i+1)+'단계 · '+row.text, String(i))));
    const selected = rows.findIndex(row => row.text === previousText);
    if (selected >= 0) stepSelect.selectedIndex = selected;
    layout();
    update();
  }
  function placePin(point) {
    const row = active();
    if (!row) return;
    row.point = point ? [...point] : null;
    cursor = row.point ?? center;
    form.dispatchEvent(new Event('input',{bubbles:true}));
    update();
  }
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    keyboard = false;
    placePin(plan((event.clientX-rect.left)*width/rect.width,(event.clientY-rect.top)*height/rect.height));
  };
  canvas.onkeydown = event => {
    const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!delta && !['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    keyboard = true;
    if (!delta) { placePin(cursor); return; }
    const [x,y] = screen(cursor);
    const stride = event.shiftKey ? 24 : 5;
    cursor = plan(Math.min(width,Math.max(0,x + delta[0]*stride)), Math.min(height,Math.max(0,y + delta[1]*stride)));
    draw();
  };
  canvas.onblur = () => { keyboard = false; draw(); };
  canvas.onfocus = () => { keyboard = true; draw(); };
  within('[data-place]').onclick = () => { placePin(byId.get(buildingSelect.value).entry); layout(); draw(); };
  within('[data-clear]').onclick = () => placePin(null);
  stepSelect.onchange = () => { layout(); update(); };
  viewSelect.onchange = () => { layout(); draw(); };
  panel.ontoggle = () => { layout(); update(); };
  [form.elements.from,form.elements.to].forEach(element => element.addEventListener('change',() => { layout(); update(); }));
  input.addEventListener('input', refreshSteps);
  refreshSteps();
  return { getPoints: () => rows.map(row => row.point) };
}
