// Plan coordinates follow the same 1280 × 1116 natural-campus drawing as the
// building footprints. The lines connect the landmarks in each student's
// directions. They do not describe the surveyed position of an indoor stair.
const describedRoutes = [
  {
    id: 'chapel-engineering-link', from: 'Y22', to: 'Y5',
    title: '채플관 4층과 공학관 연결 통로',
    departure: '60주년채플관 입구', arrival: '제5공학관 연결 통로',
    via: ['60주년채플관 4층', '학생회관 앞', '학생복지관 2층 ing커피', '제1공학관'],
    steps: [
      '60주년채플관 입구로 들어가 왼쪽 계단이나 엘리베이터로 4층에 올라가세요.',
      '4층 채플관으로 들어가 왼쪽 길을 따라 학생회관까지 올라가세요.',
      '학생회관에 들어가기 전에 우회전해 학생복지관으로 가세요.',
      '학생복지관 계단으로 2층에 올라가 왼쪽 ing커피 쪽 출구로 나가세요.',
      '출구에서 만나는 제1공학관을 지나 제5공학관으로 이어지는 연결 통로를 따라가세요.',
    ],
    points: [
      [780,143], [764,126], [748,109], [728,124], [737,149],
      [769,172], [763,186], [744,198], [728,216], [739,234],
      [750,250], [754,271], [768,295], [778,317], [794,346],
      [803,370], [814,391], [821,417],
    ],
    stepPointIndices: [0,2,5,9,17],
    warning: '학생복지관에서 계단을 이용합니다.',
  },
  {
    id: 'arts-hambak-stairs', from: 'Y2', to: 'Y9',
    title: '명진당 옆길과 함박관 육교 왼쪽 계단',
    departure: '창조예술관 정문', arrival: '함박관 1층',
    via: ['창조예술관 정문 횡단보도', '명진당 옆길', '함박관 3층 육교 왼쪽 계단'],
    steps: [
      '창조예술관 정문에서 직진해 횡단보도를 건너세요.',
      '명진당을 끼고 우회전한 뒤 직진하다가 함박관으로 향하는 길에서 좌회전하세요.',
      '함박관 3층으로 이어지는 육교의 왼쪽 계단으로 내려가세요.',
      '함박관에 들어가 한 층 더 내려가세요. 시간표의 Y9129 강의실은 1층 29호예요.',
    ],
    points: [
      [1004,299], [990,306], [976,313], [955,306], [934,300],
      [910,320], [887,341], [911,377], [919,399], [944,438],
      [925,447], [927,477], [929,504], [921,521], [932,533], [951,545],
    ],
    stepPointIndices: [0,4,12,15],
    warning: '횡단보도와 육교 옆 계단을 지납니다.',
  },
];

export const seedRoutes = describedRoutes.map(route => ({
  ...route, campusId: 'mju-yongin', builtin: true, provenance: 'student-described',
  estimated: false, timeEstimated: false, minutes: null, date: null,
  opens: '', closes: '', days: [], geometrySource: 'landmark-plan',
  stepPoints: route.stepPointIndices.map(i => route.points[i]),
}));

// A partially pinned route has individual markers, but no continuous line.
// A full line means the author explicitly placed every step on this plan.
export function geometryFromStepPoints(stepPoints) {
  const complete = stepPoints.length > 1 && stepPoints.every(point => point !== null);
  return {
    stepPoints,
    points: complete ? stepPoints : [],
    stepPointIndices: stepPoints.map((point, index) => complete ? index : null),
    geometrySource: complete ? 'student-pins' : stepPoints.some(Boolean) ? 'partial-pins' : 'none',
  };
}
