import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import retired from './api/watershed-heartbeat.js';
import legacyRetired from '../../api/watershed-heartbeat.js';
test('retired Vercel deployment has no cron and cannot evaluate or dispatch legacy alerts',()=>{
 const config=JSON.parse(readFileSync(new URL('./vercel.json',import.meta.url),'utf8'));
 assert.deepEqual(config.crons,[]);assert.deepEqual(JSON.parse(readFileSync(new URL('../../vercel.json',import.meta.url),'utf8')).crons,[]);assert.equal(config.git.deploymentEnabled,false);
 const headers={};let status,body;const response={setHeader(k,v){headers[k]=v;},status(v){status=v;return this;},json(v){body=v;return this;}};
 for(const handler of [retired,legacyRetired]){handler({},response);assert.equal(status,410);}assert.equal(body.retired,true);assert.equal(headers['Cache-Control'],'no-store');
 assert.equal(config.routes.find(r=>r.src==='/api/(.*)').dest,'https://cces-watersheds.raspy-lake-a7f4.workers.dev/api/$1');
});
