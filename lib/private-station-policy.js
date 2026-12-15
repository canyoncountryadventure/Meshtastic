// Private stations remain in Neon and gateway ingestion, but are not public telemetry.
export const PRIVATE_STATION_IDS = Object.freeze([4294967400,2425602407,1222051909,463824004,2740603892,647393146,2650172798,4241345683,3044869407,3943979587,1683604927,1439303287,1695962694,1577197109]);
export const MILL_CREEK_CUTOVER_AT='2026-12-07T00:00:00Z';
export const CASTLE_VALLEY_REPURPOSE_AT='2026-12-07T00:00:00Z';
export const currentStationReading=r=>!r?.observed_at||(![1252758033,1683604927].includes(Number(r.node_num)))||Date.parse(r.observed_at)>=Date.parse(Number(r.node_num)===1683604927?CASTLE_VALLEY_REPURPOSE_AT:MILL_CREEK_CUTOVER_AT);
const privateNodes = new Set(PRIVATE_STATION_IDS);
export function isPrivateStation(id){return privateNodes.has(Number(id));}
export function publicOnly(items){return Array.isArray(items)?items.filter(item=>!isPrivateStation(item?.node_num)&&currentStationReading(item)):items;}
export function filterPrivateTelemetry(data,authorized=false){
 if(authorized)return data;
 return {...data,stations:publicOnly(data.stations),readings:publicOnly(data.readings),
   latest:publicOnly(data.latest),recent:publicOnly(data.recent)};
}
