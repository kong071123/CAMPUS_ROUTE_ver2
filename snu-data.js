// Official names, building numbers and positions: Seoul National University Campus Map.
// https://map.snu.ac.kr/web/main.action · https://map.snu.ac.kr/api/building.action?page=1&rows=1000
// Footprints, public walking network and bus stops: © OpenStreetMap contributors (ODbL).
// https://www.openstreetmap.org/copyright · https://opendatacommons.org/licenses/odbl/1-0/
import { buildingRecords, stopRecords, nodePoints, roadLines, pathLines, stairLines } from './snu-geometry.js';

import { createCampusWalkingRouter } from './campus-walking.js';

export const snuMetersPerUnit = 2.5;
const campusId = 'snu-gwanak';
const places = new Map();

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
export const snuGetRoute = createCampusWalkingRouter({
  nodePoints, roadLines, pathLines, stairLines, metersPerUnit:snuMetersPerUnit, places,
  placeLabel: ({place, door}) => place.type ? place.name + ' 정류장 인근' :
    place.name + '(' + place.id + '동) ' + (door ? '출입구' : '인근 보행로'),
});
