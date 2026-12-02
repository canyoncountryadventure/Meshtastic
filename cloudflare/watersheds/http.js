const MAX_BYTES=1048576;

export async function authorized(request,expected,header='x-migration-key'){
 if(!expected)return false;
 const supplied=request.headers.get(header)||'';
 const hashes=await Promise.all([supplied,expected].map(s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
 const a=new Uint8Array(hashes[0]),b=new Uint8Array(hashes[1]);let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
 return supplied.length>0&&diff===0;
}
export async function boundedJson(request){
 if(Number(request.headers.get('content-length'))>MAX_BYTES)throw new RangeError('Request too large');
 const reader=request.body?.getReader();if(!reader)throw new Error('Missing body');
 const chunks=[];let size=0;
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();throw new RangeError('Request too large');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 return JSON.parse(new TextDecoder().decode(bytes));
}
