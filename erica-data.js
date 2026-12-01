import { buildingRecords } from './erica-geometry.js';
import { nodePoints, roadLines, pathLines, stairLines, crossingNodes, buildingAccess, stopRecords } from './erica-paths.js';
import { createCampusWalkingRouter } from './campus-walking.js';

export const ericaMetersPerUnit = 2;
const campusId = 'hy-erica';
const places = new Map();
const access = new Map(buildingAccess.map(([id,node,door])=>[id,{node,door}]));

export const ericaBuildings = buildingRecords.map(record => {
  const {node,door} = access.get(record.id) ?? {node:null,door:false};
  const place = {
    ...record, campusId, code:record.id, entry:node === null ? null : nodePoints[node],
    description:record.description || '한양대학교 ERICA캠퍼스 · 건물번호 '+record.id,
  };
  places.set(place.id, {node,door,place});
  return place;
});

export const ericaTransitStops = stopRecords.map(([id,name,node,direction,x,y]) => {
  const place = {id,name,node,direction,x,y,campusId,type:'bus',entry:nodePoints[node]};
  places.set(id, {node,place});
  return place;
});

const expand = line => line.map(i=>nodePoints[i]);
export const ericaRoads = roadLines.map(expand);
export const ericaWalkways = pathLines.map(expand);
export const ericaGetRoute = createCampusWalkingRouter({
  nodePoints,roadLines,pathLines,stairLines,crossingNodes,metersPerUnit:ericaMetersPerUnit,places,
  placeLabel: ({place,door}) => place.type ? place.name+' 승강장 인근' :
    place.name+'('+place.id+') '+(door?'출입구':'인근 보행로'),
});
