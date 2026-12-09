import { validateRule as baseValidate, normalizeEmails, displayRule, storedRule } from './rule-values.js';
export { normalizeEmails, displayRule, storedRule };
export const STATIONS=[[1949224949,'Pack Creek'],[2425602407,'Cottonwood Relay'],[4241345683,"Mom's Radio"],[1222051909,'Cottonwood Relay 2'],[2004386937,'Matheson Groundwater'],[1252758033,'Mill Creek'],[3044869407,'Hidden Valley'],[1577197109,'Fishlake Hightop'],[2740603892,'Moab'],[647393146,'Castle Creek at Castleton'],[2650172798,'Thousand Lake Mountain'],[3943979587,'Whitepine'],[463824004,'Puff Daddy']];
export const PARAMETERS={discharge_cfs:'Discharge (cfs)',water_level_ft:'Stage (ft)',temperature_c:'Temperature (°F)',battery_percent:'Battery (%)',offline_hours:'Station unresponsive (hours)'};
function batteryOnlyRule(body){
 const nodeNum=Number(body.node_num),threshold=Number(body.threshold),reset=Number(body.reset_value);
 if(!Number.isFinite(threshold)||!Number.isFinite(reset))throw new Error('Battery threshold and recovery must be numbers');
 if(!['above','below'].includes(body.direction))throw new Error('Choose above or below');
 if(threshold<0||threshold>100||reset<0||reset>100)throw new Error('Battery threshold and recovery must be between 0 and 100');
 if(body.direction==='above'?reset>=threshold:reset<=threshold)throw new Error('Choose a lower recovery value for an above alert, or a higher recovery value for a below alert');
 return {node_num:nodeNum,station_name:STATIONS.find(([id])=>id===nodeNum)[1],parameter:'battery_percent',direction:body.direction,threshold,reset_value:reset,enabled:body.enabled===true};
}
export function validateRule(body){
 if(!STATIONS.some(([id])=>id===Number(body.node_num)))throw new Error('Choose a watershed station');
 if(!Object.hasOwn(PARAMETERS,body.parameter))throw new Error('Choose a supported watershed parameter');
 if(body.parameter==='offline_hours'){
   const threshold=Number(body.threshold);
   if(!Number.isInteger(threshold)||threshold<1||threshold>168)throw new Error('Choose an offline duration from 1 to 168 whole hours');
   return {node_num:Number(body.node_num),station_name:STATIONS.find(([id])=>id===Number(body.node_num))[1],parameter:'offline_hours',direction:'above',threshold,reset_value:0,enabled:body.enabled===true};
 }
 if([1222051909,3943979587,463824004].includes(Number(body.node_num))){
   if(body.parameter!=='battery_percent')throw new Error('Choose battery percentage for this battery-only relay');
   return batteryOnlyRule(body);
 }
 if([2425602407,4241345683,3044869407,1577197109,2740603892,647393146,2650172798].includes(Number(body.node_num))&&!['temperature_c','battery_percent'].includes(body.parameter))throw new Error('Choose temperature or battery percentage for this relay');
 if(Number(body.node_num)===2004386937&&!['water_level_ft','temperature_c','battery_percent'].includes(body.parameter))throw new Error('Choose water depth, groundwater temperature, or battery percentage for Matheson Groundwater');
 if(Number(body.node_num)===1252758033&&!['water_level_ft','temperature_c','battery_percent'].includes(body.parameter))throw new Error('Choose stage, temperature, or battery percentage for Mill Creek');
 return baseValidate(body);
}

// Public dashboard links are used only for stations and measurements available on the public site.
export function publicAlertAllowed(rule){
 const id=Number(rule.node_num),publicIds=[1668198402,647393146,4294967296,4294967297,1252758033,1949224949,2004386937,2740603892,2425602407,1222051909];
 const publicMoab=['offline_hours','temperature_c','aht_temperature_c','relative_humidity','pm1_ug_m3','pm25_ug_m3','pm10_ug_m3','pm1_band','pm25_band','pm10_band','particles_03_per_01l','particles_05_per_01l','particles_10_per_01l','particles_25_per_01l','particles_50_per_01l','particles_100_per_01l'];
 const publicMill=['offline_hours','discharge_cfs','water_level_ft','mx2001_stage_ft','temperature_c','mx2001_temperature_c','battery_percent','voltage','channel_utilization','air_util_tx','uptime_seconds','rssi','snr','hops_away'];
 return publicIds.includes(id)&&(id!==2740603892||publicMoab.includes(rule.parameter))&&(id!==1252758033||publicMill.includes(rule.parameter));
}
export const alertDashboardUrl=rule=>rule.owner_email&&publicAlertAllowed(rule)?'https://seutwatersheds.pro/':'https://monitor.canyoncountryecological.com/';
