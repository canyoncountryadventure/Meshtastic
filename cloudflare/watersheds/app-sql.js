// Adapter for the finite, checked-in QA queries. Request values are always bound.
// Unsupported PostgreSQL constructs fail closed instead of being guessed at runtime.
export function translateSql(query){
 let sql=query.replace(/::(?:timestamptz|bigint|integer|int|numeric|jsonb|double precision)\b/g,'');
 sql=sql.replace(/BOOL_OR\(([^()]*)\)/gi,'MAX($1)');
 sql=sql.replace(/\b([a-z_][a-z0-9_.]*)\s+\?\s+'([a-z_][a-z0-9_]*)'/gi,(_,field,key)=>`json_type(${field},'$.${key}') IS NOT NULL`);
 sql=sql.replace(/NOW\(\)\s*-\s*\(?\s*\?\s*\*\s*INTERVAL\s*'1 hour'\s*\)?/gi,"strftime('%Y-%m-%dT%H:%M:%fZ','now','-' || ? || ' hours')");
 sql=sql.replace(/NOW\(\)\s*-\s*INTERVAL\s*'([0-9]+) (hours?|days?|minutes?)'/gi,(_,n,unit)=>`strftime('%Y-%m-%dT%H:%M:%fZ','now','-${n} ${unit}')`);
 sql=sql.replace(/NOW\(\)/gi,"strftime('%Y-%m-%dT%H:%M:%fZ','now')");
 if(/::|\bINTERVAL\b|BOOL_OR|FOR UPDATE|DISTINCT ON|LATERAL/i.test(sql))throw new Error('Unsupported SQL dialect in checked-in query');
 return sql;
}
const JSON_FIELDS=new Set(['metrics','radio','rating_curve','checks','recipients','measurements']);
const BOOL_FIELDS=new Set(['enabled','active','has_temp','has_stage','included_in_rating']);
export function d1Sql(db){
 return async(strings,...values)=>{
  const query=translateSql(strings.join('?'));
  const results=(await db.prepare(query).bind(...values.map(v=>typeof v==='boolean'?Number(v):v)).all()).results;
  return results.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v!==null&&JSON_FIELDS.has(k)?JSON.parse(v):v!==null&&BOOL_FIELDS.has(k)?Boolean(v):v])));
 };
}
