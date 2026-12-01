import { ericaBuildings } from './erica-data.js';

// Current room codes use the campus map number. Older course listings use
// separate Y numbers, e.g. Y003-0101 and Y209-0101 both refer to 제1학술관.
// 2025 LIONS 시간표, p. 4: https://lions.hanyang.ac.kr/upload/RefLions/2/4/2025_26222346/250203_2025-1%20%EB%B6%84%EB%B0%98%EB%B3%84%20%EC%8B%9C%EA%B0%84%ED%91%9C%28%EC%A0%84%EA%B3%84%EC%97%B4%29.pdf#page=4
// https://www.hanyang.ac.kr/ko/web/www/-118 · https://e-space.hanyang.ac.kr/
// https://goerica.hanyang.ac.kr/upload/BBS0061/202512301139414ZKBHJ.PDF#page=102
const formerBuildingIds = {
  '001':'101', '002':'205', '003':'209', '004':'208', '005':'301', '006':'104',
  '007':'202', '011':'402', '012':'111', '013':'201', '015':'206', '016':'109',
  '017':'203', '021':'303', '022':'304', '023':'110', '024':'502', '025':'207',
  '026':'105', '027':'308', '038':'305', '041':'312', '042':'309', '045':'403',
  '048':'311', '049':'307'
};
const numbered = new Map(ericaBuildings.map(b => [b.id,b]));
const normalize = input => String(input ?? '').normalize('NFKC').trim()
  .replace(/[‐‑‒–—−]/g,'-').replace(/\s*-\s*/g,'-');
const roomToken = '(?:B\\d{2,4}|\\d{3,4})[A-Z]?(?:-\\d{1,2})?';
const separated = new RegExp('^Y\\s*(\\d{2,3})(?:-|\\s+)('+roomToken+')(?:\\s*호(?:실)?)?$','i');
const compact = /^Y(\d{3})(B?\d{4}[A-Z]?(?:-\d{1,2})?)$/i;
const names = ericaBuildings.flatMap(building =>
  [building.name,...(building.aliases || [])].filter(Boolean)
    .map(name => ({key:normalize(name).replace(/\s/g,'').toUpperCase(),building}))
).sort((a,b)=>b.key.length-a.key.length);
const roomOnly = new RegExp('^[-·]?('+roomToken+')(?:호(?:실)?)?$','i');

export function ericaRoomParts(input) {
  const value=normalize(input).toUpperCase();
  const match=separated.exec(value) || compact.exec(value);
  if (!match) return null;
  const prefix=match[1].padStart(3,'0');
  return {buildingId:formerBuildingIds[prefix] || prefix, room:match[2]};
}

export function parseEricaRoom(input) {
  const value=normalize(input).toUpperCase();
  let parts=ericaRoomParts(value);
  if (!parts) {
    const joined=value.replace(/\s/g,'');
    for (const {key,building} of names) {
      if (!joined.startsWith(key)) continue;
      const match=roomOnly.exec(joined.slice(key.length));
      if (match) { parts={buildingId:building.id,room:match[1]}; break; }
    }
  }
  const building=parts && numbered.get(parts.buildingId);
  if (!building) return null;
  const room=parts.room.replace(/^0(?=\d{3})/,'');
  const roomLabel=room+'호';
  const canonicalRoom=room.replace(/^(\d{3})(?=$|[A-Z-])/,'0$1');
  const code=/^\d{3}$/.test(building.id) ? 'Y'+building.id+'-'+canonicalRoom : building.name+' '+roomLabel;
  return {code, buildingId:building.id, building,
    floor:null, room, roomLabel, label:building.name+' '+roomLabel};
}

export function readEricaCourseText(lines) {
  const text=normalize(lines.join(' '));
  const tokens=text.matchAll(/(?<![A-Z\d])Y\s*(?:\d{2,3}(?:\s*-\s*|\s+)B?\d{3,4}|\d{7})[A-Z]?(?:-\d{1,2})?(?:\s*호(?:실)?)?(?![A-Z\d-])/gi);
  for (const token of tokens) {
    const parsed=parseEricaRoom(token[0]);
    if (parsed) return {name:(text.slice(0,token.index)+' '+text.slice(token.index+token[0].length)).trim(), code:parsed.code};
  }
  for (let start=0; start<lines.length; start++) {
    const room=parseEricaRoom(lines.slice(start).join(' '));
    if (room) return {name:lines.slice(0,start).join(' '),code:room.code};
  }
  return {name:text,code:''};
}
