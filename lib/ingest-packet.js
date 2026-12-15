// Shared packet validation and normalization for Vercel and Cloudflare.
const KNOWN_STATIONS = new Map([
  [1252758033, 'Mill Creek'],
  [1436900584, 'Hidden Valley (historic)'],
  [2224121796, 'Infra_i04 (historic)'], // retained historic identity; never map to Spare RAK
  [2740603892, 'Moab'],
  [1577197109, 'Fishlake Hightop'],
  [1949224949, "Pack Creek"],
  [2650172798, 'Thousand Lake Mountain'],
  [4241345683, "Mom's Radio"], // !fccdcc93, formerly SMLA; portable RAK client
  [1222051909, 'Mill Creek'], // !48d70845, RAK4631 router
  [2004386937, 'Matheson Groundwater'], // !77788479, GW01 groundwater well
  [1668198402, 'South Cottonwood'], // replacement MX2001; ultrasonic remains remote ingest
  [1695962694, 'Cottonwood Creek'], // !65165646, CC01: MB stage and MX2001 stage/temperature
  [2425602407, 'Cottonwood Relay'], // !9093c167, CC02
  [3044869407, 'Hidden Valley'], // !b57d051f, formerly Revived; deployed October 16
  [1683604927, 'Small Seed'], // !6459c5bf, Power Dam MX2001
  [647393146, 'Castle Creek at Castleton'], // Seeed !26966f7a
  [463824004, 'Puff Daddy'], // !1ba56484, Heltec V4 battery-only
  [3943979587, 'Whitepine'], // !eb145a43, battery-only relay
]);

const ACCEPTED_TYPES = new Set(['telemetry', 'device', 'mx2001', 'rock_test', 'soil', 'water_distance', 'mx2501', 'air_quality']);
const PAUSED_INGEST_NODES = new Set([3388602087,1695962694,1252758033]);
const MAX_BATCH_SIZE = 64;

function parseJson(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
}

function normalizeBodies(input) {
  const parsed = parseJson(input);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.batch)) return parsed.batch;
  return [parsed];
}

function finiteOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function nodeNumber(body) {
  const direct = finiteOrNull(body?.from ?? body?.node_num);
  if (direct !== null) return Math.trunc(direct);

  const source = body?.sender ?? body?.mesh_source;
  if (typeof source === 'string' && /^![0-9a-f]{8}$/i.test(source)) {
    return Number.parseInt(source.slice(1), 16);
  }
  return null;
}

function observedIso(body) {
  const seconds = finiteOrNull(body?.timestamp);
  if (seconds !== null && seconds > 0) {
    const d = new Date(seconds * 1000);
    if (Number.isFinite(d.getTime())) return d.toISOString();
  }

  if (typeof body?.observed_at === 'string') {
    const d = new Date(body.observed_at);
    if (Number.isFinite(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

function telemetryType(body) {
  if (body.type === 'air_quality') return 'air_quality';
  if (body.type === 'device') return 'device';
  if (body.type === 'mx2001') return 'mx2001';
  if (body.type === 'mx2501') return 'mx2501';
  if (body.type === 'rock_test') return 'rock_test';
  if (body.type === 'soil') return 'soil';
  if (body.type === 'water_distance') return 'water_distance';
  return 'environment';
}

function temperatureC(body) {
  const p = body?.payload && typeof body.payload === 'object' ? body.payload : {};
  return finiteOrNull(p.temperature_c ?? p.temperature);
}

function radioObject(body) {
  const nested = body?.radio && typeof body.radio === 'object' ? body.radio : {};
  return {
    rssi: finiteOrNull(body?.rssi ?? nested.rssi),
    snr: finiteOrNull(body?.snr ?? nested.snr),
    hop_start: finiteOrNull(body?.hop_start ?? nested.hop_start),
    hop_limit: finiteOrNull(body?.hop_limit ?? nested.hop_limit),
    hops_away: finiteOrNull(body?.hops_away ?? body?.hops_used ?? nested.hops_away ?? nested.hops_used),
    relay_node: body?.relay_node ?? nested.relay_node ?? null,
    relay_id: body?.relay_id ?? nested.relay_id ?? null,
    relay_name: body?.relay_name ?? nested.relay_name ?? null,
    channel: finiteOrNull(body?.channel ?? nested.channel),
    gateway: body?.gateway ?? body?.sender ?? body?.mesh_source ?? nested.gateway ?? null,
  };
}

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new Error('Expected a JSON object');
  }
  if (!ACCEPTED_TYPES.has(body.type)) {
    throw new Error(`Unsupported type: ${String(body.type)}`);
  }
  if (!body.payload || typeof body.payload !== 'object' || Array.isArray(body.payload)) {
    throw new Error('payload must be an object');
  }

  const nodeNum = nodeNumber(body);
  if (nodeNum === null) throw new Error('Missing node number/from');
  if (!KNOWN_STATIONS.has(nodeNum)) {
    throw new Error(`Node ${nodeNum} is not an approved telemetry station`);
  }

  if (nodeNum === 463824004 && body.type !== 'device') throw new Error('Puff Daddy accepts device battery telemetry only');
  if (nodeNum === 1668198402 && body.type !== 'mx2001') throw new Error('South Cottonwood uses this endpoint only for MX2001');
  if (body.type === 'air_quality') {
    const p=body.payload, has=k=>Object.hasOwn(p,k);
    const range=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
    const pm=['pm1_ug_m3','pm25_ug_m3','pm10_ug_m3'];
    const hasPm=pm.some(has),hasAht=has('temperature_c')||has('relative_humidity');
    if(nodeNum!==2740603892||p.source!=='heltec_wired'||(!hasPm&&!hasAht)||
       (hasPm&&!pm.every(k=>Number.isInteger(p[k])&&range(p[k],0,65535)))||
       (hasAht&&(!range(p.temperature_c,-50,150)||!range(p.relative_humidity,0,100))))
      throw new Error('Invalid wired air-quality reading or source');
  }
  if (body.type === 'mx2501') {
    const p=body.payload;
    const range=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
    const uint=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
    const mac=typeof p.logger_mac==='string'?p.logger_mac.toUpperCase():'';
    if (![1949224949,1683604927,1252758033,647393146,1222051909].includes(nodeNum)||!uint(body.from,4294967295)||!uint(body.packet_id,4294967295)||body.packet_id===0||
        p.protocol!==1||p.logger_model!=='MX2501'||!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)||mac==='00:00:00:00:00:00'||mac==='FF:FF:FF:FF:FF:FF'||
        (nodeNum===1949224949&&mac!=='D6:72:72:0F:FD:05')||(nodeNum===647393146&&mac!=='E4:62:55:EF:45:37')||(nodeNum===1222051909&&mac!=='F4:5E:4C:E3:AF:48')||!uint(p.sequence,65535)||
        !range(p.ph,0,14)||!range(p.temperature_c,-20,60)||!range(p.electrode_mv,-512,512))
      throw new Error('Invalid MX2501 telemetry or source');
  }
  if (body.type === 'telemetry' && temperatureC(body) === null) {
    throw new Error('Telemetry packet has no temperature');
  }
  // Type-specific validity: a soil node is not a temperature sensor; the
  // ultrasonic stage is only valid following field calibration.
  if (body.type === 'soil' &&
      (![2004386937, 4241345683, 3044869407].includes(nodeNum) || !Number.isFinite(Number(body.payload.soil_moisture_percent)) ||
       Number(body.payload.soil_moisture_percent) < 0 || Number(body.payload.soil_moisture_percent) > 100)) {
    throw new Error('Invalid soil moisture reading or source node');
  }
  if (body.type === 'water_distance' && ![1949224949, 1695962694, 2004386937].includes(nodeNum)) {
    throw new Error('Water-distance packets are only approved for Pack Creek and Cottonwood Creek');
  }

  return nodeNum;
}

export { KNOWN_STATIONS, PAUSED_INGEST_NODES, MAX_BATCH_SIZE, parseJson, normalizeBodies, nodeNumber, observedIso, telemetryType, temperatureC, radioObject, validate };
