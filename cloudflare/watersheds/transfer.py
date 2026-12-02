"""Copy and verify the watershed replica. Credentials stay in a private file.

Usage: python3 transfer.py /absolute/private/connection.json /absolute/private/checkpoint
This only reads Neon and writes the dedicated D1 replica through its authenticated API.
"""
import concurrent.futures, datetime, decimal, hashlib, json, pathlib, sys, time, urllib.parse, urllib.request

HERE=pathlib.Path(__file__).resolve().parent
CATALOG=json.loads((HERE/'catalog.json').read_text())
BASE='https://cces-watershed-ingest.raspy-lake-a7f4.workers.dev'

def request(url,payload=None,headers=None):
    data=json.dumps(payload,separators=(',',':')).encode() if payload is not None else None
    for attempt in range(4):
        try:
            req=urllib.request.Request(url,data=data,headers={'Content-Type':'application/json','User-Agent':'CCES-Migration/1.0',**(headers or {})})
            with urllib.request.urlopen(req,timeout=45) as response: return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code<500 and error.code!=429: raise RuntimeError(f'HTTP {error.code}: {error.read().decode()[:200]}') from None
            if attempt==3: raise RuntimeError(f'HTTP {error.code}') from None
        except (TimeoutError,urllib.error.URLError):
            if attempt==3: raise RuntimeError('Connection failed') from None
        time.sleep(min(2**attempt,4))

def source(config,query,params=None):
    host=urllib.parse.urlsplit(config['dsn']).hostname
    return request('https://'+host+'/sql',{'query':query,'params':params or []},{'Neon-Connection-String':config['dsn'],'Neon-Raw-Text-Output':'false','Neon-Array-Mode':'false'})['rows']

def json_value(value):
    # JSON numbers have one semantic type; 1.0 and 1 hash identically without
    # confusing numeric values with strings or booleans.
    if value is None:return ['null']
    if isinstance(value,bool):return ['boolean',value]
    if isinstance(value,(int,float)):return ['number',str(decimal.Decimal(str(value)).normalize())]
    if isinstance(value,str):return ['string',value]
    if isinstance(value,list):return ['array',[json_value(x) for x in value]]
    if isinstance(value,dict):return ['object',[[k,json_value(value[k])] for k in sorted(value)]]
    raise TypeError('Unsupported JSON value')

def normalize(value,column):
    if value is None:return None
    kind=column['data_type']
    if kind=='boolean':return int(value is True or value==1 or value in ('t','true'))
    if kind in ('json','jsonb'):
        return json_value(json.loads(value) if isinstance(value,str) else value)
    if kind in ('integer','bigint','smallint'):return int(value)
    if kind in ('numeric','real','double precision'):return str(decimal.Decimal(str(value)).normalize())
    if kind=='timestamp with time zone':
        dt=datetime.datetime.fromisoformat(str(value).replace('Z','+00:00'))
        return dt.astimezone(datetime.timezone.utc).isoformat(timespec='microseconds')
    return str(value)

def canonical(row,columns):
    value={c['column_name']:normalize(row.get(c['column_name']),c) for c in columns}
    return json.dumps(value,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()+b'\n'

def main():
    config=json.loads(pathlib.Path(sys.argv[1]).read_text());out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
    auth={'x-migration-key':config['migrationKey']}
    manifest_path=out/'manifest.json'
    manifests=json.loads(manifest_path.read_text()) if '--resume' in sys.argv and manifest_path.exists() else {}
    for table,columns in CATALOG['groups'].items():
        if '--resume' in sys.argv and manifests.get(table,{}).get('verified') and (out/(table+'.json')).exists():
            print(json.dumps({'table':table,'verified_checkpoint':True,'source_rows':manifests[table]['source_rows']}),flush=True)
            continue
        keys=CATALOG['pkeys'][table]
        order=','.join('"'+key+'"' for key in keys)
        # One source query provides a consistent per-table snapshot, saved before
        # any network writes. All rows including invalid historic dates survive.
        saved=out/(table+'.json');reuse='--resume' in sys.argv and saved.exists()
        rows=json.loads(saved.read_text()) if reuse else source(config,f'SELECT * FROM "{table}" ORDER BY {order}')
        saved.write_text(json.dumps(rows,separators=(',',':')))
        batch_size=min(200,(100//len(columns))*40)
        def upload(start):
            result=request(BASE+'/internal/import',{'table':table,'rows':rows[start:start+batch_size]},auth)
            if result.get('imported')!=len(rows[start:start+batch_size]):raise RuntimeError('Incomplete import: '+table)
            return start
        # Distinct source identities make these bounded batches independent.
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            for count,_ in enumerate(pool.map(upload,range(0,0 if reuse else len(rows),batch_size)),1):
                if count%25==0: print(json.dumps({'table':table,'copied':min(count*batch_size,len(rows)),'total':len(rows)}),flush=True)
        expected=hashlib.sha256();actual=hashlib.sha256();returned=[];offset=0
        for row in rows:expected.update(canonical(row,columns))
        def download(offset):
            return request(BASE+'/internal/export?'+urllib.parse.urlencode({'table':table,'offset':offset}),headers=auth)['rows']
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            for page in pool.map(download,range(0,max(1,len(rows)),200)):returned.extend(page)
        if len(rows)%200==0:returned.extend(download(len(rows)))
        for row in returned:actual.update(canonical(row,columns))
        verified=len(rows)==len(returned) and expected.hexdigest()==actual.hexdigest()
        manifests[table]={'source_rows':len(rows),'d1_rows':len(returned),'source_sha256':expected.hexdigest(),'d1_sha256':actual.hexdigest(),'verified':verified}
        (out/'manifest.json').write_text(json.dumps(manifests,indent=2))
        print(json.dumps({'table':table,'source_rows':len(rows),'d1_rows':len(returned),'verified':verified}),flush=True)
        if not verified:raise RuntimeError('Replica content mismatch: '+table)
    request(BASE+'/internal/verified',{},auth)
    print(json.dumps({'baseline_verified':True,'tables':len(manifests),'rows':sum(x['source_rows'] for x in manifests.values())}),flush=True)

if __name__=='__main__':main()
