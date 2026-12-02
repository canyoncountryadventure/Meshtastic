import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {KNOWN_STATIONS} from '../../lib/ingest-packet.js';
export function database(){
 const sqlite=new DatabaseSync(':memory:');
 for(const file of ['schema.sql','native-schema.sql','app-schema.sql'])sqlite.exec(readFileSync(new URL(file,import.meta.url),'utf8'));
 const db={prepare(sql){let values=[];return {bind(...v){values=v;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;},async all(){return {results:sqlite.prepare(sql).all(...values)};},async run(){return {meta:sqlite.prepare(sql).run(...values)};},exec(){return {results:sqlite.prepare(sql).all(...values)};}};},async batch(statements){sqlite.exec('BEGIN IMMEDIATE');try{const result=statements.map(s=>s.exec());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 for(const [id,name]of KNOWN_STATIONS)sqlite.prepare('INSERT INTO creek_stations(node_num,station_name,waterbody) VALUES(?,?,?)').run(id,name,name);
 sqlite.exec('INSERT INTO cc01_gateway_control(id) VALUES(1)');
 const kv=new Map();const BACKUP={async get(key,options){const v=kv.get(key);return v===undefined?null:options?.type==='json'?JSON.parse(v):v;},async put(key,value){kv.set(key,value);},async delete(key){kv.delete(key);},async list({prefix,limit}){return {keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).slice(0,limit).map(name=>({name})),list_complete:true};}};
 return {sqlite,db,kv,env:{DB:db,BACKUP,OWNER_PASSWORD:'owner-test-password',INGEST_KEY:'test-ingest',APP_MODE:'staging',APP_ORIGIN:'https://watershed.test',INGEST_ENABLED:'true',ALERTS_ENABLED:'false',EMAIL_SENDER:'test@example.test',EMAIL_PROVIDER_KEY:'provider-test'}};
}
