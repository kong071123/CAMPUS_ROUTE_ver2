// Official names, building numbers and positions: Seoul National University Campus Map.
// https://map.snu.ac.kr/web/main.action · https://map.snu.ac.kr/api/building.action?page=1&rows=1000
// Footprints, public walking network and bus stops: © OpenStreetMap contributors (ODbL).
// https://www.openstreetmap.org/copyright · https://opendatacommons.org/licenses/odbl/1-0/
import { buildingRecords, stopRecords, nodePoints, roadLines, pathLines, stairLines } from './snu-geometry.js';

export const snuMetersPerUnit = 2.5;
const campusId = 'snu-gwanak';
const places = new Map();
const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * snuMetersPerUnit;

export const snuBuildings = buildingRecords.map(([id, name, category, x, y, node, door, height, footprint, alias]) => {
  const place = { id, code: id, name, category, campusId, x, y, footprint, height, aliases: alias ? [alias] : [],
    entry: node === null ? null : nodePoints[node], description: '서울대학교 관악캠퍼스 ' + id + '동' + (alias && alias !== name ? ' · ' + alias : '') };
  places.set(id, { node, door, place });
  return place;
});

export const snuTransitStops = stopRecords.map(([id, name, node, direction]) => {
  const entry = nodePoints[node];
  const place = { id, name, entry, x: entry[0], y: entry[1], type: 'bus', campusId, direction };
  places.set(id, { node, place });
  return place;
});

const expand = line => line.map(id => nodePoints[id]);
export const snuRoads = roadLines.map(expand);
export const snuWalkways = pathLines.map(expand);
const graph = nodePoints.map(() => []);
const stairs = new Set(stairLines);
function connect(lines, kind) {
  lines.forEach((line, index) => {
    const type = kind === 'path' && stairs.has(index) ? 'stairs' : kind;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      if (a === b) continue;
      const length = metres(nodePoints[a], nodePoints[b]);
      graph[a].push({ node: b, length, type });
      graph[b].push({ node: a, length, type });
    }
  });
}
connect(roadLines, 'road');
connect(pathLines, 'path');

// Each origin's search tree is reused for nearby stops and timetable lookups.
const trees = new Map();
function walkingTree(start, mode) {
  const cacheKey = start + '/' + mode;
  if (trees.has(cacheKey)) return trees.get(cacheKey);
  const cost = new Float64Array(graph.length).fill(Infinity);
  const parents = new Int32Array(graph.length).fill(-1);
  const types = new Array(graph.length);
  const queue = new Set([start]);
  cost[start] = 0;
  while (queue.size) {
    let current = -1;
    for (const node of queue) if (current < 0 || cost[node] < cost[current]) current = node;
    queue.delete(current);
    for (const edge of graph[current]) {
      const weight = mode === 'main' && edge.type !== 'road' ? (edge.type === 'stairs' ? 3 : 1.7) : 1;
      const next = cost[current] + edge.length * weight;
      if (next >= cost[edge.node]) continue;
      cost[edge.node] = next;
      parents[edge.node] = current;
      types[edge.node] = edge.type;
      queue.add(edge.node);
    }
  }
  const result = { parents, types };
  if (trees.size >= 16) trees.delete(trees.keys().next().value);
  trees.set(cacheKey, result);
  return result;
}

const turnAt = (a, b, c) => {
  const dx1 = b[0] - a[0], dy1 = b[1] - a[1], dx2 = c[0] - b[0], dy2 = c[1] - b[1];
  return Math.atan2(dx1 * dy2 - dy1 * dx2, dx1 * dx2 + dy1 * dy2) * 180 / Math.PI;
};
const placeLabel = ({ place, door }) => place.type ? place.name + ' 정류장 인근' : place.name + '(' + place.id + '동) ' + (door ? '출입구' : '인근 보행로');

export function snuGetRoute(fromId, toId, mode = 'short') {
  const from = places.get(fromId), to = places.get(toId);
  if (!from || !to || fromId === toId || from.node === null || to.node === null || from.node === to.node) return null;
  const { parents, types } = walkingTree(from.node, mode);
  if (parents[to.node] < 0) return null;
  const ids = [];
  for (let n = to.node; n !== -1; n = parents[n]) ids.push(n);
  ids.reverse();
  const points = ids.map(n => nodePoints[n]), last = points.length - 1;
  const lengths = [0], anchors = [0];
  const turns = new Map();
  for (let i = 1; i <= last; i++) lengths.push(lengths[i - 1] + metres(points[i - 1], points[i]));
  for (let i = 1; i < last; i++) {
    const before = types[ids[i]], after = types[ids[i + 1]];
    // Look across short digitized vertices before deciding which way to turn.
    let p = i - 1, q = i + 1;
    while (p > 0 && lengths[i] - lengths[p] < 6) p--;
    while (q < last && lengths[q] - lengths[i] < 6) q++;
    const angle = turnAt(points[p], points[i], points[q]);
    const fork = new Set(graph[ids[i]].map(edge => edge.node)).size >= 3;
    const isTurn = fork && Math.abs(angle) >= 35;
    const stairChange = before !== after && (before === 'stairs' || after === 'stairs');
    const since = lengths[i] - lengths[anchors[anchors.length - 1]];
    if (lengths[last] - lengths[i] < 4 || since < (stairChange ? 4 : 12)) continue;
    if (stairChange || isTurn || since > 140) {
      anchors.push(i);
      if (isTurn) turns.set(i, angle > 0 ? '오른쪽' : '왼쪽');
    }
  }
  anchors.push(last);
  const directions = anchors.map((i, index) => {
    if (i === last) return placeLabel(to) + '에 도착해요.';
    const end = anchors[index + 1], dist = Math.max(1, Math.round(lengths[end] - lengths[i]));
    const first = i === 0 ? placeLabel(from) + '에서 출발해 ' : '';
    const turn = turns.get(i);
    const action = turn ? '갈림길에서 ' + turn + '으로 돌아 ' : '';
    const type = types[ids[i + 1]] === 'stairs' ? '계단을' : '표시된 길을';
    return first + action + type + ' 따라 약 ' + dist + 'm 이동하세요.';
  });
  const distance = Math.max(1, Math.round(lengths[last]));
  return { from: fromId, to: toId, fromId, toId, mode, points, steps: directions, directions,
    stepPointIndices: anchors, stepPoints: anchors.map(i => points[i]), distance,
    minutes: Math.max(1, Math.ceil(distance / 75)), estimated: true };
}
