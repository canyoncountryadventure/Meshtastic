export const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
export class ApiError extends Error {constructor(message,status=400){super(message);this.status=status;}}
export const number=value=>value===null||value===undefined||value===''||typeof value==='boolean'?null:Number.isFinite(Number(value))?Number(value):null;
export const parse=value=>typeof value==='string'?JSON.parse(value):value;
export const all=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
export const first=async(db,sql,...args)=>db.prepare(sql).bind(...args).first();
export const run=async(db,sql,...args)=>db.prepare(sql).bind(...args).run();
export function decodeReading(row){return {...row,metrics:parse(row.metrics||'{}'),radio:parse(row.radio||'{}')};}
export function decodeRule(row){return {...row,recipients:parse(row.recipients||'[]'),enabled:Boolean(row.enabled),active:Boolean(row.active)};}
export function sameOrigin(request){const origin=request.headers.get('origin');return !origin||origin===new URL(request.url).origin;}
export const placeholders=items=>items.map(()=>'?').join(',');
export const now=()=>new Date().toISOString();
