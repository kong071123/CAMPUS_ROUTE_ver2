import { buildingById, getRoute, transitStops, metersPerPlanUnit } from './active-campus.js';

// Bounds refer to the vertices in the two landmark polylines in community.js.
// Each interval follows the movement described by its corresponding instruction.
const describedWalks = {
  'chapel-engineering-link': { floors: 4, sections: [[0,2],[2,5],[5,9],[9,11],[11,17]] },
  'arts-hambak-stairs': { floors: 2, sections: [[0,2],[2,12],[12,14],[14,15]] },
};

function planMinutes(points, floors = 0) {
  if (!points || points.length < 2) return null;
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i], [prevX, prevY] = points[i-1];
    length += Math.hypot(x-prevX,y-prevY);
  }
  // Use the active campus projection and a walking pace of 75 m/min.
  // Add half a minute per narrated floor change in the two unmeasured reports.
  return Math.max(1, Math.ceil(length * metersPerPlanUnit / 75 + floors * 0.5));
}

function forwardSections(route) {
  const anchors = route.stepPointIndices || [];
  return route.steps.map((_, i) => {
    const start = anchors[i], end = anchors[i+1] ?? start;
    return Number.isInteger(start) && Number.isInteger(end) && start >= 0 &&
      end >= start && end < (route.points?.length ?? 0) ? [start, end] : null;
  });
}

function standardDirections(route) {
  const placeName = id => buildingById[id]?.name || transitStops.find(stop => stop.id === id)?.name;
  const landmarks = route.steps.map((description, i) => {
    if (i === 0) return placeName(route.from) + (buildingById[route.from] ? ' 출입구' : '');
    if (i === route.steps.length - 1) return placeName(route.to) + (buildingById[route.to] ? ' 출입구' : '');
    return description.replace(/ 경유$/, '');
  });
  return landmarks.map((landmark, i) => {
    if (i === landmarks.length-1) return route.steps[i] + '.';
    return landmark + '에서 ' + landmarks[i+1] + '까지 표시된 보행로를 따라가세요.';
  });
}

export function prepareNavigationRoute(route) {
  if (!route || route.kind) return route;
  const standard = route.estimated === true;
  const description = route.builtin && describedWalks[route.id];
  const measured = !standard && Number.isFinite(route.minutes) && route.minutes > 0;
  const etaMinutes = measured || standard ? route.minutes : planMinutes(route.points, description?.floors);
  const etaBasis = measured ? 'measured' : etaMinutes ? 'plan' : null;
  const etaBasisLabel = measured ? '학생 실측 기준' :
    description ? '지도 거리·층간 이동 기준' : etaMinutes ? '지도 거리 기준' : '';
  const etaLabel = etaMinutes
    ? (measured ? '예상 ' : '예상 약 ') + etaMinutes + '분 · ' + etaBasisLabel
    : '도보 시간 정보 없음';
  return {
    ...route,
    id: route.id || 'walk-' + route.from + '-' + route.to,
    kind: standard ? 'standard' : 'student',
    sourceLabel: standard ? '일반 도보 경로' : '학생 제보 지름길',
    etaMinutes, etaLabel, etaBasis, etaBasisLabel,
    steps: standard ? route.directions ?? standardDirections(route) : route.steps,
    stepSegments: description?.sections || forwardSections(route),
    geometrySource: standard ? 'campus-walkways' : route.geometrySource,
  };
}

// The caller filters reports by opening hours and sorts by measured time.
export function navigationRoute(from, to, eligibleReports = [], chosenId = null) {
  if (!from || !to || from === to) return null;
  const reports = eligibleReports.filter(report => report.from === from && report.to === to);
  const preferred = reports.find(report => report.id === chosenId) || reports[0];
  return prepareNavigationRoute(preferred || getRoute(from, to));
}
