import * as mju from './campus-data.js';
import { snuBuildings, snuRoads, snuWalkways, snuTransitStops, snuGetRoute, snuMetersPerUnit } from './snu-data.js';
import { parseSnuRoom } from './snu-rooms.js';

const supported = ['mju-yongin', 'snu-gwanak'];
function selectedCampus() {
  const requested = new URLSearchParams(globalThis.location?.search).get('campus');
  if (supported.includes(requested)) return requested;
  try {
    const saved = globalThis.localStorage?.getItem('cw.campus.v1');
    if (supported.includes(saved)) return saved;
  } catch {}
  return mju.campusId;
}

export const campusId = selectedCampus();
const gwanak = campusId === 'snu-gwanak';
export const buildings = gwanak ? snuBuildings : mju.buildings;
export const buildingById = gwanak ? Object.fromEntries(buildings.map(b => [b.id, b])) : mju.buildingById;
export const roads = gwanak ? snuRoads : mju.roads;
export const walkways = gwanak ? snuWalkways : mju.walkways;
export const transitStops = gwanak ? snuTransitStops : mju.transitStops;
export const getRoute = gwanak ? snuGetRoute : mju.getRoute;
export const parseRoom = gwanak ? parseSnuRoom : mju.parseRoom;
export const courses = gwanak ? [] : mju.courses;
export const metersPerPlanUnit = gwanak ? snuMetersPerUnit : 0.8;
export const campusSource = gwanak ? 'https://map.snu.ac.kr/web/main.action' : mju.campusSource;
export const transitSource = gwanak ? 'https://www.snu.ac.kr/about/gwanak/shuttles/campus_shuttles' : mju.transitSource;
export const campusInfo = gwanak ? {
  university: '서울대학교', name: '관악캠퍼스', english: 'SEOUL NATIONAL UNIVERSITY', location: 'GWANAK CAMPUS',
  roomExample: '301동 417호', searchHint: '301동 417호 또는 중앙도서관', origin: '63', destination: '62', transitOrigin: '63'
} : {
  university: '명지대학교', name: '자연캠퍼스', english: 'MYONGJI UNIVERSITY', location: 'YONGIN CAMPUS',
  roomExample: 'Y9129 · 함박관 1층 29호', searchHint: 'Y9129 또는 함박관', origin: 'Y22', destination: 'Y5', transitOrigin: 'Y9'
};

export { koreaClock, timeMinutes } from './campus-data.js';
export function getTransfer(schedule, date, dismissed, routeFinder) {
  return mju.getTransfer(schedule, date, dismissed, routeFinder, parseRoom);
}
