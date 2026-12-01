// The positions follow the supplied, 1280 × 1116 natural-campus plan.
// Source for building names and classroom prefixes: the university campus map
// and its student guide. The map's numbered legend is separate from room codes.
export const campusSource = 'https://www.mju.ac.kr/campusMap/mjukr/view.do?findType=B';
export const buildingCodeSource = 'https://mju.ac.kr/bbs/3e/884/175388/download.do';
export const campusId = 'mju-yongin';

const places = [
  // Prefix, name, category, centre, approach, location description
  ['Y9', '함박관', '강의동', 951, 545, 921, 521, '방목기념관과 차세대과학관 사이에 있는 강의동'],
  ['Y2', '창조예술관', '강의동', 1047, 269, 1004, 299, '명진당 맞은편, 대운동장 방향의 강의동'],
  ['Y22', '60주년채플관', '강의동', 748, 109, 780, 143, '정문에서 학생회관으로 향하는 길에 있는 채플관'],
  ['Y3', '명진당', '도서관', 943, 361, 906, 383, '창조예술관과 제5공학관 사이에 있는 자연캠퍼스 도서관'],
  ['Y', '제1공학관', '강의동', 778, 317, 741, 333, '학생복지관 남쪽, 제5공학관 옆의 공학 강의동'],
  ['Y5', '제5공학관', '강의동', 821, 417, 851, 449, '제1공학관과 제2공학관 사이의 공학 강의동'],
  ['Y8', '제2공학관', '강의동', 729, 477, 759, 496, '공학관 구역에서 디자인조형센터로 이어지는 길의 강의동'],
  ['Y1', '학생회관', '학생시설', 786, 184, 815, 192, '60주년채플관 옆 학생 편의시설'],
  ['Y21', '학생복지관', '학생시설', 739, 234, 761, 261, '학생회관과 제1공학관 사이의 학생 편의시설'],
  ['Y23', '차세대과학관', '강의동', 1036, 510, 1012, 486, '함박관과 체육관 사이의 교육·연구동'],
  ['Y16', '방목기념관', '학생시설', 833, 548, 811, 529, '제2공학관 맞은편, 함박관 옆의 기념관'],
  ['Y17', '산학협력관', '연구동', 885, 610, 867, 633, '함박관과 소운동장 사이에 있는 산학협력 시설'],
  ['Y6', '체육문화관', '강의동', 1210, 390, 1180, 367, '체육관과 대운동장 사이에 있는 예체능관'],
  ['Y7', '체육관', '체육시설', 1159, 432, 1128, 411, '체육문화관 옆의 실내 체육시설'],
  ['Y18', '공동실험동', '연구동', 625, 269, 648, 285, '학생복지관 맞은편의 실험 시설'],
  ['Y12', '디자인조형센터', '강의동', 565, 664, 588, 686, '제2공학관 아래쪽 디자인·건축 구역의 강의동'],
  ['Y13', '제4공학관', '강의동', 365, 886, 380, 860, '제3공학관 옆의 공학 강의동'],
  ['Y19', '제3공학관', '강의동', 197, 846, 218, 821, '제4공학관과 야외음악당 사이의 공학 강의동'],
  ['Y24', '하이브리드구조실험센터', '연구동', 517, 1070, 508, 1046, '제4공학관에서 이어지는 길 끝의 실험 시설'],
  ['Y30', '명현관', '생활관', 103, 174, 127, 177, '생활관 구역 후문 쪽에 있는 기숙사'],
  ['Y31', '명덕관', '생활관', 124, 78, 140, 114, '명현관 옆의 기숙사'],
  ['Y32', '생활관 3동', '생활관', 299, 190, 303, 207, '생활관 4동·5동과 연결되는 생활관 구역'],
  ['Y33', '생활관 4동', '생활관', 358, 133, 350, 156, '생활관 구역의 동쪽 건물'],
  ['Y34', '생활관 5동', '생활관', 232, 137, 254, 149, '생활관 구역의 서쪽 건물'],
];

export const buildings = places.map(([id, name, category, x, y, ex, ey, description]) =>
  ({ id, code: id, name, category, x, y, entry: [ex, ey], description, campusId })
);
export const buildingById = Object.fromEntries(buildings.map(place => [place.id, place]));

export function parseRoom(input) {
  const code = String(input ?? '').normalize('NFKC').toUpperCase().trim()
    .replace(/호(?:실)?$/, '').replace(/[\s-]/g, '');
  // Always reserve the final three digits for floor + the two-digit room.
  // Thus Y22217 is Y22 + 217, while Y2217 is Y2 + 217.
  const match = /^(Y\d{0,2})([1-9])(\d{2})$/.exec(code);
  const building = match && buildingById[match[1]];
  if (!building) return null;
  const floor = Number(match[2]), room = Number(match[3]);
  const roomLabel = floor + '층 ' + room + '호';
  return { code, buildingId: building.id, building, floor, room, roomLabel, label: building.name + ' ' + roomLabel };
}

const periods = [
  ['conversation-mon', '영어회화4', 1, '10:00', '10:50', 'Y9238', '#cd7567'],
  ['ai-mon', 'AI사회와인간', 1, '11:00', '12:50', 'Y2532', '#cda95f'],
  ['python-mon', '파이썬프로그래밍입문', 1, '14:00', '16:50', 'Y9129', '#93ad61'],
  ['chapel-tue', '채플', 2, '10:00', '10:50', 'Y22217', '#6bb2a7'],
  ['english-tue', '영어4', 2, '11:00', '11:50', 'Y9528', '#6c8fc9'],
  ['discussion-tue', '발표와토의', 2, '12:00', '13:50', 'Y2511', '#d79658'],
  ['photo-tue', '사진영상미디어의이해', 2, '14:00', '16:50', 'Y9110', '#8975be'],
  ['conversation-wed', '영어회화4', 3, '10:00', '10:50', 'Y9238', '#cd7567'],
  ['ai-wed', 'AI사회와인간', 3, '12:00', '12:50', 'Y2532', '#cda95f'],
  ['bible-wed', '성서와인간이해', 3, '13:00', '14:50', 'Y2523', '#65aa78'],
  ['english-thu', '영어4', 4, '11:00', '11:50', 'Y9528', '#6c8fc9'],
  ['discussion-thu', '발표와토의', 4, '12:00', '12:50', 'Y2511', '#d79658'],
];
export const courses = periods.map(([id, name, day, start, end, room, color]) =>
  ({ id, name, day, start, end, room, color, buildingId: parseRoom(room).buildingId })
);

export const transitSource = 'https://www.mju.ac.kr/mjukr/506/subview.do';
export const transitStops = [
  { id: 'bus-hambak', type: 'bus', name: '함박관 정류장', direction: '창조관 방면', entry: [928, 449] },
  { id: 'bus-creative', type: 'bus', name: '창조관 정류장', direction: '버스관리사무소 방면', entry: [974, 311] },
  { id: 'bus-myeongjin', type: 'bus', name: '명진당 정류장', direction: '제3공학관 방면', entry: [943, 275] },
  { id: 'station-mju', type: 'station', name: '명지대역', direction: '1번 출구', entry: null },
];
const destinations = { ...buildingById, ...Object.fromEntries(transitStops.map(stop => [stop.id, stop])) };

// Named junctions can be used as landmarks in both directions. The remaining
// vertices trace curves and keep the on-screen route aligned with the map.
const junctions = {
  gate: [865, 53, '정문'], gateFork: [877, 199, '학생회관 앞 갈림길'],
  chapel: [863, 155, '채플관 앞길'], student: [824, 222, '학생회관 앞 광장'],
  welfare: [779, 267, '학생복지관 앞길'], eng1: [700, 323, '제1공학관 옆 갈림길'],
  eng5: [732, 380, '제5공학관 옆길'], eng8: [784, 493, '제2공학관 앞 갈림길'],
  eng5Front: [865, 476, '제5공학관 앞길'], hFront: [925, 447, '함박관 앞길'],
  hWalk: [929, 504, '함박관 앞 보행로'], mainTurn: [1027, 397, '명진당 옆 삼거리'],
  artsSouth: [999, 348, '창조예술관 옆길'], arts: [976, 313, '창조예술관 앞길'],
  libraryTop: [943, 271, '명진당 앞길'], libCorner: [847, 248, '명진당 광장 입구'],
  libWest: [887, 341, '명진당 광장'], libSouth: [919, 399, '명진당 옆 보행로'],
  sci: [1126, 547, '차세대과학관 옆길'], gym: [1083, 470, '체육관 앞길'],
  stadium: [1199, 324, '대운동장 옆길'], courts: [1113, 209, '농구장 옆길'],
  gymNorth: [1100, 298, '창조예술관 뒤편 갈림길'],
  cooperation: [923, 653, '산학협력관 앞길'], field: [754, 657, '소운동장 입구'],
  designEast: [739, 547, '디자인조형센터 갈림길'], designFront: [626, 687, '디자인조형센터 앞길'],
  designLower: [534, 763, '야외음악당 옆길'], engineeringWest: [361, 799, '제4공학관 갈림길'],
  eng3Turn: [258, 806, '제3공학관 진입로'], engineeringEnd: [489, 981, '실험센터 진입로'],
  experiment: [667, 311, '공동실험동 앞길'], residence: [453, 231, '생활관 진입로'],
  dorm: [309, 238, '생활관 앞길'], dormWest: [182, 239, '명현관 앞 갈림길'],
  rear: [65, 30, '후문'], rearSide: [53, 177, '생활관 서쪽 길'],
};
const corridorLines = [
  ['gate', [875, 112], 'chapel', 'gateFork', [910, 236], 'libraryTop', 'arts', 'artsSouth', 'mainTurn', 'gym', 'sci', [1140, 586], [1128, 611], [1052, 625], 'cooperation', [860, 676], [844, 704], 'field'],
  ['gateFork', 'student', 'welfare', 'eng1', 'eng5', [757, 435], 'eng8', [809, 500], 'eng5Front', 'hFront', [987, 417], 'mainTurn'],
  ['student', 'libCorner', [874, 294], 'libWest', [911, 377], 'libSouth', [944, 438], 'hFront'],
  ['artsSouth', [1045, 329], 'gymNorth', [1129, 290], [1142, 291], [1165, 346], 'stadium'],
  ['gymNorth', 'courts', [1125, 117], [1144, 83], [1087, 73], [965, 53], 'gate'],
  ['courts', [1150, 260], 'stadium', [1238, 343], [1290, 356]],
  ['eng8', [763, 514], 'designEast', [739, 601], 'field', [715, 706], [647, 737], 'designLower', [424, 782], 'engineeringWest', 'eng3Turn', [189, 793], [111, 735], [77, 703], [72, 542], [43, 419], [65, 274], 'rearSide', 'rear'],
  ['eng1', 'experiment', [579, 300], [525, 248], 'residence', [395, 235], 'dorm', [256, 228], 'dormWest', [116, 242], [84, 235], 'rearSide'],
  ['field', [692, 621], [687, 602], [650, 534], [656, 522], [676, 523], [708, 572], [702, 623], [677, 657], 'designFront', [564, 726], [489, 750], [456, 729]],
  ['engineeringWest', [392, 850], [429, 893], 'engineeringEnd', [520, 1017], [532, 1047]],
  ['eng3Turn', [249, 844], [214, 871]],
  ['dormWest', [206, 156], [238, 111], [277, 95], [338, 99], [389, 127]],
  ['gate', [752, 54], [652, 84], [582, 99], [553, 103], [483, 99], [404, 95], [324, 72], [211, 62], 'rear'],
];
const walkingLines = [
  ['hFront', 'hWalk', [954, 493], [982, 474], [1002, 455], 'mainTurn'],
  ['hWalk', [893, 510], [863, 526], [827, 534], 'designEast'],
  ['libSouth', [954, 382], [969, 369], 'artsSouth'],
  ['libWest', [910, 320], [934, 300], 'arts'],
  ['welfare', 'libCorner'], ['designFront', [664, 687], [717, 673], 'field'],
];
export const roads = corridorLines.map(line => line.map(ref => (typeof ref === 'string' ? junctions[ref] : ref).slice(0, 2)));
export const walkways = walkingLines.map(line => line.map(ref => (typeof ref === 'string' ? junctions[ref] : ref).slice(0, 2)));

const connections = {
  Y9: 'hWalk', Y2: 'arts', Y22: 'chapel', Y3: 'libWest', Y: 'eng1', Y5: 'eng5Front', Y8: 'eng8',
  Y1: 'student', Y21: 'welfare', Y23: [982, 474], Y16: [827, 534], Y17: 'cooperation',
  Y6: 'stadium', Y7: 'gym', Y18: 'experiment', Y12: 'designFront', Y13: [392, 850],
  Y19: 'eng3Turn', Y24: [520, 1017], Y30: 'dormWest', Y31: [206, 156],
  Y32: 'dorm', Y33: [338, 99], Y34: [238, 111],
  'bus-hambak': 'hFront', 'bus-creative': 'arts', 'bus-myeongjin': 'libraryTop',
};
const nodes = new Map();
const edges = new Map();
function resolveNode(ref) {
  const place = destinations[ref];
  const [x, y, name] = typeof ref === 'string' ? (junctions[ref] || place.entry) : ref;
  const key = x + ',' + y;
  if (!nodes.has(key)) {
    nodes.set(key, { x, y, name: name || '' });
    edges.set(key, []);
  }
  return key;
}
function connect(line, kind) {
  const keys = line.map(resolveNode);
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (a === b) continue;
    const p = nodes.get(a), q = nodes.get(b);
    const distance = Math.hypot(p.x - q.x, p.y - q.y);
    edges.get(a).push({ to: b, distance, kind });
    edges.get(b).push({ to: a, distance, kind });
  }
}
corridorLines.forEach(line => connect(line, 'main'));
walkingLines.forEach(line => connect(line, 'path'));
Object.entries(connections).forEach(([place, node]) => connect([place, node], 'entry'));

function shortestPath(start, end, preferMain) {
  const costs = new Map([[start, 0]]), parents = new Map(), open = new Set([start]);
  while (open.size) {
    let current;
    for (const key of open) if (current === undefined || costs.get(key) < costs.get(current)) current = key;
    if (current === end) {
      const path = [end];
      while (parents.has(path[0])) path.unshift(parents.get(path[0]));
      return path;
    }
    open.delete(current);
    for (const edge of edges.get(current)) {
      const penalty = preferMain && edge.kind === 'path' ? 4 : 1;
      const cost = costs.get(current) + edge.distance * penalty;
      if (cost < (costs.get(edge.to) ?? Infinity)) {
        costs.set(edge.to, cost);
        parents.set(edge.to, current);
        open.add(edge.to);
      }
    }
  }
  return null;
}

export function getRoute(fromId, toId, mode = 'short') {
  const from = destinations[fromId], to = destinations[toId];
  if (!from?.entry || !to?.entry || fromId === toId) return null;
  const path = shortestPath(resolveNode(fromId), resolveNode(toId), mode === 'main');
  if (!path) return null;
  const points = path.map(key => { const { x, y } = nodes.get(key); return [x, y]; });
  let total = 0;
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    lengths.push(total);
  }
  const stepPointIndices = [0], steps = [from.name + (from.type ? ' 출발' : ' 출입구에서 출발')];
  for (let i = 1; i < path.length - 1; i++) {
    const name = nodes.get(path[i]).name;
    const previousLength = lengths[stepPointIndices[stepPointIndices.length - 1]];
    if (name && lengths[i] - previousLength >= 45 && total - lengths[i] >= 33) {
      steps.push(name + ' 경유');
      stepPointIndices.push(i);
    }
  }
  steps.push(to.name + (to.type ? ' · ' + to.direction : ' 출입구 도착'));
  stepPointIndices.push(points.length - 1);
  // Projected plan distance; allow 75 metres per minute for ordinary walking.
  const distance = Math.max(5, Math.round(total * 0.80 / 5) * 5);
  return { from: fromId, to: toId, fromId, toId, mode, points, steps, stepPointIndices,
    stepPoints: stepPointIndices.map(i => points[i]), distance, minutes: Math.max(1, Math.ceil(distance / 75)),
    estimated: true };
}

export function getNearestBus(fromId) {
  const candidates = transitStops.filter(stop => stop.type === 'bus')
    .map(stop => ({ stop, route: getRoute(fromId, stop.id) })).filter(item => item.route);
  candidates.sort((a, b) => a.route.distance - b.route.distance);
  return candidates[0] || null;
}

export function timeMinutes(value) {
  const parts = /^(\d\d?):([0-5]\d)$/.exec(String(value));
  if (!parts || Number(parts[1]) > 23) return NaN;
  return Number(parts[1]) * 60 + Number(parts[2]);
}

// South Korea observes UTC+09:00 year-round. UTC accessors on the shifted
// clock make these values independent of the browser's own time zone.
export function koreaClock(date = new Date()) {
  const local = new Date(date.getTime() + 9 * 3600_000);
  return { day: local.getUTCDay() || 7, minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    date: local.toISOString().slice(0, 10) };
}

export function getNextClass(schedule = courses, date = new Date()) {
  const { day, minutes } = koreaClock(date);
  let next = null;
  for (const course of schedule) {
    let daysAhead = (Number(course.day) - day + 7) % 7;
    const start = timeMinutes(course.start);
    if (!Number.isFinite(start)) continue;
    if (daysAhead === 0 && start < minutes) daysAhead = 7;
    const minutesUntil = daysAhead * 1440 + start - minutes;
    if (!next || minutesUntil < next.minutesUntil) next = { ...course, daysAhead, minutesUntil };
  }
  return next;
}

export function getTransfer(schedule = courses, date = new Date(), arrivedId = null, routeFinder = () => null, roomParser = parseRoom) {
  const today = koreaClock(date);
  const dayCourses = schedule.filter(course => Number(course.day) === today.day)
    .sort((a, b) => timeMinutes(a.start) - timeMinutes(b.start));
  for (let i = 1; i < dayCourses.length; i++) {
    const previous = dayCourses[i - 1], next = dayCourses[i];
    const departed = timeMinutes(previous.end), starts = timeMinutes(next.start), ends = timeMinutes(next.end);
    if (starts < departed || starts - departed > 30 || today.minutes < departed || today.minutes >= Math.min(starts + 10, ends)) continue;
    const id = [today.date, previous.id, next.id].join('/');
    if (arrivedId === id) return null;
    const remaining = starts - today.minutes;
    const origin = roomParser(previous.room)?.buildingId || previous.buildingId;
    const destination = roomParser(next.room)?.buildingId || next.buildingId;
    const same = Boolean(origin && origin === destination);
    const route = same ? null : routeFinder(origin, destination);
    const walkingMinutes = route?.etaMinutes ?? route?.minutes;
    const minutes = Number.isFinite(walkingMinutes) && walkingMinutes > 0 ? walkingMinutes + 2 : null;
    const slack = minutes == null ? null : remaining - minutes;
    let status, message;
    if (remaining <= 0) { status = 'started'; message = '수업이 시작됐어요'; }
    else if (same) { status = 'same'; message = '같은 건물 · 강의실을 확인하세요'; }
    else if (!route) { status = 'unknown'; message = '등록된 경로가 없어 이동 시간을 계산할 수 없어요'; }
    else if (minutes === null) { status = 'unknown'; message = '학생 제보 경로 · 도보 시간 미측정'; }
    else if (slack >= 3) { status = 'comfortable'; message = '걸어도 여유 있어요'; }
    else if (slack >= 0) { status = 'hurry'; message = '서둘러요!'; }
    else { status = 'late'; message = '뛰어야 할 만큼 촉박해요!'; }
    return { id, previous, next, remaining, minutes, slack, status, message, route };
  }
  return null;
}
