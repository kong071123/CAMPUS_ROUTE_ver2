import { snuBuildings } from './snu-data.js';

// SNU identifies buildings and complete room numbers separately, including
// hyphens in either part. Examples: https://cse.snu.ac.kr/ko/about/facilities
// and https://ece.snu.ac.kr/community/academics?bbsidx=43731&md=v
const roomPattern = /^(\d{1,4}[A-Z]?(?:-\d{1,2}[A-Z]?)?)(?:\s*동\s*|\s+|-)([A-Z]?\d{2,4}[A-Z]?(?:-\d{1,2}[A-Z]?)?)(?:\s*호(?:실)?)?$/;
const normalize = value => String(value ?? '').normalize('NFKC').trim()
  .replace(/[‐‑‒–—−]/g, '-').replace(/\s*-\s*/g, '-');
const numberedBuildings = new Map(snuBuildings.map(building => [building.id, building]));

export function snuRoomParts(input) {
  const value = normalize(input).toUpperCase();
  if (numberedBuildings.has(value)) return null;
  const match = roomPattern.exec(value);
  return match ? {buildingId: match[1], room: match[2]} : null;
}

export function parseSnuRoom(input) {
  const parts = snuRoomParts(input);
  const building = parts && numberedBuildings.get(parts.buildingId);
  if (!building) return null;
  const room = parts.room;
  const roomLabel = room + '호';
  return {code: building.id + '-' + room, buildingId: building.id, building, floor: null, room,
    roomLabel, label: building.name + ' ' + roomLabel};
}

// OCR can put a course name and its room on one line, or wrap the location.
export function readSnuCourseText(lines) {
  const text = normalize(lines.join(' '));
  const candidates = text.matchAll(/(?<![A-Z\d-])\d{1,4}[A-Z]?(?:-\d{1,2}[A-Z]?)?(?:\s*동\s*|\s+|-)[A-Z]?\d{2,4}[A-Z]?(?:-\d{1,2}[A-Z]?)?(?:\s*호(?:실)?)?(?![A-Z\d-])/gi);
  for (const candidate of candidates) {
    const parsed = parseSnuRoom(candidate[0]);
    if (parsed) {
      const name = text.slice(0, candidate.index) + ' ' + text.slice(candidate.index + candidate[0].length);
      return {name: name.trim(), code: parsed.code};
    }
  }
  return {name: lines.join(' '), code: ''};
}
