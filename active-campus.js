import * as mju from './campus-data.js';
import { snuBuildings, snuRoads, snuWalkways, snuTransitStops, snuGetRoute, snuMetersPerUnit } from './snu-data.js';
import { parseSnuRoom } from './snu-rooms.js';
import { ericaBuildings, ericaRoads, ericaWalkways, ericaTransitStops, ericaGetRoute, ericaMetersPerUnit } from './erica-data.js';
import { parseEricaRoom } from './erica-rooms.js';

const campuses = new Map([
  [mju.campusId, {
    ...mju, metersPerPlanUnit: 0.8,
    info: {
      university: '명지대학교', name: '자연캠퍼스', english: 'MYONGJI UNIVERSITY', location: 'YONGIN CAMPUS',
      roomExample: 'Y9129 · 함박관 1층 29호', searchHint: 'Y9129 또는 함박관', origin: 'Y22', destination: 'Y5', transitOrigin: 'Y9'
    }
  }],
  ['snu-gwanak', {
    buildings: snuBuildings, roads: snuRoads, walkways: snuWalkways, transitStops: snuTransitStops,
    getRoute: snuGetRoute, parseRoom: parseSnuRoom, courses: [], metersPerPlanUnit: snuMetersPerUnit,
    campusSource: 'https://map.snu.ac.kr/web/main.action', transitSource: 'https://www.snu.ac.kr/about/gwanak/shuttles/campus_shuttles',
    info: {
      university: '서울대학교', name: '관악캠퍼스', english: 'SEOUL NATIONAL UNIVERSITY', location: 'GWANAK CAMPUS',
      roomExample: '301동 417호', searchHint: '301동 417호 또는 중앙도서관', origin: '63', destination: '62', transitOrigin: '63'
    }
  }],
  ['hy-erica', {
    buildings: ericaBuildings, roads: ericaRoads, walkways: ericaWalkways, transitStops: ericaTransitStops,
    getRoute: ericaGetRoute, parseRoom: parseEricaRoom, courses: [], metersPerPlanUnit: ericaMetersPerUnit,
    campusSource: 'https://www.hanyang.ac.kr/web/www/map_erica', transitSource: 'https://www.hanyang.ac.kr/shuttle_guide',
    info: {
      university: '한양대학교', name: 'ERICA캠퍼스', english: 'HANYANG UNIVERSITY', location: 'ERICA · ANSAN',
      roomExample: 'Y209-0101 · 제1학술관 101호', searchHint: 'Y209-0101 또는 제1학술관', origin: '103', destination: '401', transitOrigin: '103'
    }
  }],
]);
function selectedCampus() {
  const requested = new URLSearchParams(globalThis.location?.search).get('campus');
  if (campuses.has(requested)) return requested;
  try {
    const saved = globalThis.localStorage?.getItem('cw.campus.v1');
    if (campuses.has(saved)) return saved;
  } catch {}
  return mju.campusId;
}

export const campusId = selectedCampus();
const active = campuses.get(campusId);
export const { buildings, roads, walkways, transitStops, getRoute, parseRoom, courses,
  metersPerPlanUnit, campusSource, transitSource, info: campusInfo } = active;
export const buildingById = active.buildingById ?? Object.fromEntries(buildings.map(place => [place.id, place]));

export { koreaClock, timeMinutes } from './campus-data.js';
export function getTransfer(schedule, date, dismissed, routeFinder) {
  return mju.getTransfer(schedule, date, dismissed, routeFinder, parseRoom);
}
