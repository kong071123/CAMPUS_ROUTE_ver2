import { icon } from './icons.js';
import { createCampusMap } from './campus-map.js';

const schools = [
  { id: 'mju', name: '명지대학교', short: 'MJU', en: 'Myongji University', aliases: '명지대', color: '#89abff', deep: '#244eaa', campuses: [
    ['mju-yongin', '자연캠퍼스', '용인', true], ['mju-seoul', '인문캠퍼스', '서울'],
  ] },
  { id: 'snu', name: '서울대학교', short: 'SNU', en: 'Seoul National University', aliases: '서울대 관악 서울 관악구', color: '#b3c1ff', deep: '#0f0f70', campuses: [['snu-gwanak', '관악캠퍼스', '서울', true]] },
  { id: 'korea', name: '고려대학교', short: 'KU', en: 'Korea University', aliases: '고려대 고대', color: '#f39aa7', deep: '#9a2940', campuses: [['ku-seoul', '서울캠퍼스', '서울'], ['ku-sejong', '세종캠퍼스', '세종']] },
  { id: 'yonsei', name: '연세대학교', short: 'YS', en: 'Yonsei University', aliases: '연세대 연대', color: '#83aafa', deep: '#164b9c', campuses: [['ys-sinchon', '신촌캠퍼스', '서울'], ['ys-intl', '국제캠퍼스', '인천']] },
  { id: 'hanyang', name: '한양대학교', short: 'HY', en: 'Hanyang University', aliases: '한양대 한대 한양대에리카 한양대ERICA 안산', color: '#81c7ff', deep: '#0e4a84', campuses: [['hy-seoul', '서울캠퍼스', '서울'], ['hy-erica', 'ERICA캠퍼스', '안산', true]] },
  { id: 'skku', name: '성균관대학교', short: 'SKKU', en: 'Sungkyunkwan University', aliases: '성균관대 성대', color: '#a7c86d', deep: '#486729', campuses: [['skku-human', '인문사회과학캠퍼스', '서울'], ['skku-natural', '자연과학캠퍼스', '수원']] },
];

const storageKey = 'cw.campus.v1';
let sessionCampusId = null;

function campusRecord(school, campus) {
  const [id, name, city, available = false] = campus;
  return { id, campusId: id, schoolId: school.id, university: school.name, name, city, available, color: school.color, deep: school.deep };
}

function findCampus(id) {
  for (const school of schools) {
    const campus = school.campuses.find(record => record[0] === id);
    if (campus) return campusRecord(school, campus);
  }
  return null;
}

export function getCampusPreference() {
  const linked = findCampus(new URLSearchParams(globalThis.location?.search).get('campus'));
  if (linked?.available) return linked;
  let id = sessionCampusId;
  try { id = localStorage.getItem(storageKey) || id; } catch {}
  const campus = findCampus(id);
  return campus?.available ? campus : null;
}

// Original navigation pictograms depict each school's published symbol.
const horse = '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none"><path fill="currentColor" d="m8 31 4-8 7-5-5 1.5-4-.5-3-3 9-9 3.5-.5 2-4 2 4 5 1-2 2c6 2 8 8 7 16l-2.5-2.5.5 5.5-4-2 .5 4.5H8Z"/><path d="M15 14.5 18 13m1 9c5-3.5 7-6 6-10" stroke="var(--horse-ink,#203e75)" stroke-width="1.7" stroke-linecap="round"/></svg>';
const symbols = {
  mju: ['백마', 'https://mjedu.mju.ac.kr/mjukr/167/subview.do'],
  snu: ['샤 정문', 'https://www.snu.ac.kr/about/symbol/symbol', '<path d="m4 31 12-21 12 21M24 29V6h7M24 15h9m-9 7h9"/>'],
  korea: ['호랑이', 'https://koreanstudies.korea.ac.kr/koreaSejong/7789/subview.do', '<path d="M7 16C3 6 9 4 15 10c4-2 6-2 10 0 6-6 12-4 8 6 1 9-5 16-13 19C12 32 6 25 7 16Zm10-5 3 5 3-5M8 18l6 3-5 1m23-4-6 3 5 1m-15 3 4 2 4-2m-4 2v4"/>'],
  yonsei: ['독수리', 'https://mirae.yonsei.ac.kr/sc/235/subview.do', '<path d="m3 10 13 6 4 5 4-5 13-6-5 9-7 2 5 1-5 3-4 1 3 6-4-2-4 2 3-6-4-1-5-3 5-1-7-2z" fill="currentColor" stroke-width="1"/>'],
  hanyang: ['사자', 'https://www.hanyang.ac.kr/web/www/hanyang-s-symbol', '<path d="m20 3 5 4 5-1 2 6 4 4-2 7 1 4-6 2-3 6-6-2-6 2-3-6-6-2 1-5-2-6 4-4 2-6 5 1z"/><path d="m12 15 3-2 5 2 5-2 3 2-1 9-7 5-7-5zM17 21l3 2 3-2"/>'],
  skku: ['은행잎', 'https://www.skku.edu/skku/about/symbol/symbol_01.do', '<path d="M20 29C13 24 7 23 3 17 6 10 12 6 18 5l2 8 2-8c7 1 12 6 15 12-4 6-10 7-17 12Z"/><path d="m20 29-9-13m9 13 9-13m-9 13 2 7"/>'],
};

function mark(school) {
  if (school.id === 'mju') return horse;
  const drawing = symbols[school.id]?.[2];
  return drawing ? '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + drawing + '</svg>' : '<span aria-hidden="true">' + school.short + '</span>';
}

function setColors(el, school) {
  el.style.setProperty('--university-color', school.color);
  el.style.setProperty('--university-deep', school.deep);
}

export function applyCampusTheme(campus) {
  const school = schools.find(item => item.id === campus?.schoolId);
  if (!school) return;
  const root = document.documentElement;
  root.dataset.campusSchool = school.id;
  root.dataset.campus = campus.id;
  setColors(root, school);
  root.style.setProperty('--blue', school.color);
  const switcher = document.querySelector('#campus-info');
  if (switcher) {
    switcher.innerHTML = '<span class="cw-header-mark">' + mark(school) + '</span><span>' + school.name + '</span><span class="campus-divider"></span><span>' + campus.name + '</span>' + icon('chevron-down');
    switcher.setAttribute('aria-label', school.name + ' ' + campus.name + ' · 학교와 캠퍼스 변경');
  }
}

const initialConsonants = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function normalize(value) { return value.toLowerCase().replace(/\s+/g, ''); }
function searchTerms(value) { return value.trim().toLowerCase().split(/\s+/).filter(Boolean); }
function initials(value) {
  return [...value].map(char => {
    const code = char.charCodeAt(0) - 44032;
    return code >= 0 && code <= 11171 ? initialConsonants[Math.floor(code / 588)] : char;
  }).join('');
}

export function mountCampusSelection(container, { onSelect, onCancel } = {}) {
  const saved = getCampusPreference();
  let school = schools.find(record => saved?.schoolId === record.id) || schools[0];
  let campus = findCampus(saved?.id || school.campuses[0][0]);
  let previewMap = null;
  const wrapper = document.createElement('div');
  wrapper.className = 'cw-select';
  wrapper.innerHTML =
    '<div class="cw-picker-heading"><div><span class="cw-overline"><i></i>CAMPUSWAY</span><h1>학교·캠퍼스 선택<span>.</span></h1></div>' +
    (onCancel ? '<button type="button" class="cw-cancel" data-cancel>닫기 ' + icon('x') + '</button>' : '') +
    '</div><div class="cw-columns"><section class="cw-preview" aria-label="선택한 캠퍼스 미리보기">' +
    '<div class="cw-preview-scene" aria-hidden="true"></div><div class="cw-preview-caption"><div class="cw-preview-id"></div><div class="cw-preview-school"></div><div class="cw-preview-loc"></div></div>' +
    '<div class="cw-preview-foot"></div><a class="cw-symbol-source" target="_blank" rel="noopener"></a></section><div class="cw-controls"><section class="cw-school-section"><h2>학교 선택</h2>' +
    '<label class="cw-search">' + icon('search') + '<input type="search" aria-label="학교 또는 캠퍼스 검색" placeholder="학교, 캠퍼스 또는 지역 검색"></label>' +
    '<div class="cw-schools" aria-label="학교 목록"></div></section><section class="cw-campus-section"><h2>캠퍼스 선택</h2><div class="cw-campuses" aria-label="캠퍼스 목록"></div></section>' +
    '<button type="button" class="cw-enter"></button></div></div>';
  container.replaceChildren(wrapper);
  const get = selector => wrapper.querySelector(selector);
  const search = get('input');
  const list = get('.cw-schools');
  const campusList = get('.cw-campuses');
  const start = get('.cw-enter');
  function filteredSchools() {
    const terms = searchTerms(search.value);
    return schools.filter(item => {
      const keywords = normalize([item.name, item.short, item.en, item.aliases, ...item.campuses.flatMap(([, name, city]) => [name, city])].join(' '));
      return terms.every(term => keywords.includes(term) || initials(keywords).includes(term));
    });
  }
  function renderSchools() {
    const choices = filteredSchools();
    list.innerHTML = choices.map(item =>
      '<button type="button" class="cw-school" style="--choice:' + item.color + ';--choice-dark:' + item.deep + '" data-school="' + item.id + '" aria-pressed="' + (item.id === school.id) + '">' +
      '<span class="cw-school-mark">' + mark(item) + '</span><span>' + item.name + '</span>' + (item.id === school.id ? icon('check') : '') + '</button>'
    ).join('') || '<p class="cw-no-results" role="status">검색 결과가 없어요.</p>';
  }
  function renderCampus() {
    setColors(wrapper, school);
    wrapper.dataset.school = school.id;
    campusList.innerHTML = school.campuses.map(([id, name, city, available]) =>
      '<button type="button" class="cw-campus" data-campus="' + id + '" aria-pressed="' + (id === campus.id) + '"><span class="cw-radio"></span><span class="cw-campus-name">' +
      name + ' <small>· ' + city + '</small></span><span class="cw-status ' + (available ? 'cw-available' : '') + '">' + (available ? '이용 가능' : '지도 미등록') + '</span></button>'
    ).join('');
    get('.cw-preview-id').innerHTML = '<span class="cw-hero-mark">' + mark(school) + '</span><span>' + school.en + '</span>';
    get('.cw-preview-school').textContent = school.name;
    get('.cw-preview-loc').innerHTML = icon('pin') + campus.city + '<b>·</b>' + campus.name;
    get('.cw-preview-foot').innerHTML = campus.available ? icon('layers') + campus.name + ' 3D 조감도' : icon('map') + '캠퍼스 지도 미등록';
    const symbolSource = get('.cw-symbol-source');
    const [symbolName, source] = symbols[school.id];
    symbolSource.href = source;
    symbolSource.innerHTML = symbolName + icon('external');
    symbolSource.setAttribute('aria-label', school.name + ' ' + symbolName + ' 상징 소개 (새 창)');
    const scene = get('.cw-preview-scene');
    previewMap?.destroy();
    previewMap = null;
    if (campus.available) {
      scene.innerHTML = '<canvas></canvas>';
      previewMap = createCampusMap(scene.firstElementChild, { campusId: campus.id });
      previewMap.setLabels(false);
      if (campus.id === 'mju-yongin') previewMap.zoomBy(.8);
    } else {
      scene.innerHTML = '<span class="cw-watermark">' + mark(school) + '</span>';
    }
    start.disabled = !campus.available;
    start.innerHTML = campus.available ? school.name + ' ' + campus.name + '로 시작하기' + icon('arrow') : '캠퍼스 지도 미등록';
  }
  function handleClick(event) {
    const button = event.target.closest('button');
    if (!button || !wrapper.contains(button)) return;
    if (button.matches('[data-school]')) {
      school = schools.find(record => record.id === button.dataset.school);
      const terms = searchTerms(search.value);
      const matching = school.campuses.filter(([, name, city]) => {
        const campusName = normalize(name.replace(/캠퍼스$/, ''));
        return terms.some(term => {
          const text = term.replace('에리카', 'erica');
          return text === city || text.includes(campusName) || normalize(name + city).includes(text);
        });
      });
      campus = campusRecord(school, (matching.length === 1 && matching[0]) || school.campuses.find(([id]) => id === campus.id) || school.campuses.find(([, , , available]) => available) || school.campuses[0]);
      renderSchools(); renderCampus();
      list.querySelector('[data-school="' + school.id + '"]')?.focus({ preventScroll: true });
    } else if (button.matches('[data-campus]')) {
      campus = findCampus(button.dataset.campus);
      renderCampus();
      campusList.querySelector('[data-campus="' + campus.id + '"]').focus({ preventScroll: true });
    } else if (button === start && campus.available) {
      sessionCampusId = campus.id;
      try { localStorage.setItem(storageKey, campus.id); } catch {}
      applyCampusTheme(campus);
      onSelect?.(campus);
    } else if (button.hasAttribute('data-cancel')) onCancel?.();
  }
  search.addEventListener('input', renderSchools);
  wrapper.addEventListener('click', handleClick);
  renderSchools(); renderCampus();
  return () => {
    previewMap?.destroy(); previewMap = null;
    search.removeEventListener('input', renderSchools);
    wrapper.removeEventListener('click', handleClick);
    wrapper.remove();
  };
}
