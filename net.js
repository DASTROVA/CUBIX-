let me=0;
export async function join(){
  try{const r=await fetch('api/world');if(!r.headers.get('content-type')?.includes('json'))return null;return await r.json();}catch{return null;}
}
export const send=m=>fetch('api/send',{method:'POST',body:JSON.stringify({...m,from:me})}).catch(()=>{});
export function listen(id,fn){me=id;new EventSource('api/events?id='+id).onmessage=e=>fn(JSON.parse(e.data));}
