import test from 'node:test';
import assert from 'node:assert/strict';
import { ComplianceBuddyClient, ComplianceBuddyError } from '../src/compliance-client.js';
const payload={tenantId:'tenant-1',returnId:'return-2026',taxpayer:{name:'Synthetic'},facts:{taxYear:2026}};
function client(fetcher:typeof fetch,timeoutMs=15000){return new ComplianceBuddyClient({baseUrl:'https://buddy.example/',bridgeKey:'synthetic-key',fetcher,timeoutMs});}
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
async function refused(p:Promise<unknown>,state:string,reason:RegExp){await assert.rejects(p,e=>{assert.ok(e instanceof ComplianceBuddyError);assert.equal(e.state,state);assert.match(e.message,reason);assert.ok(!e.message.includes('private'));return true;});}
test('real client preserves JSON data and configured key/redirect guard',async()=>{
 let calls=0;const c=client(async(url,init)=>{calls++;assert.equal(String(url),'https://buddy.example/api/bridge/compliance/analyze');assert.equal(init?.redirect,'error');assert.equal(new Headers(init?.headers).get('x-bridge-key'),'synthetic-key');assert.deepEqual(JSON.parse(String(init?.body)),payload);return json({returnId:payload.returnId,issues:[]});});
 assert.deepEqual(await c.analyze(payload),{returnId:payload.returnId,issues:[]});assert.equal(calls,1);
});
test('raw exception and rejected upstream body are not disclosed',async()=>{
 await refused(client(async()=>{throw new Error('private certificate path or payload');}).analyze(payload),'SOURCE_UNAVAILABLE',/could not be completed/);
 await refused(client(async()=>json({error:'private return data'},403)).analyze(payload),'UPSTREAM_REJECTED',/HTTP 403/);
});
test('write network failure is uncertain, never automatically retried',async()=>{
 let calls=0;await refused(client(async()=>{calls++;throw new Error('private');}).generateNote(payload),'UNKNOWN_EXTERNAL_STATE',/could not be completed/);assert.equal(calls,1);
});
test('invalid UTF-8 is rejected instead of replacement-character acceptance',async()=>{
 const bytes=Buffer.concat([Buffer.from('{"value":"'),Buffer.from([0xff]),Buffer.from('"}')]);
 await refused(client(async()=>new Response(bytes,{headers:{'content-type':'application/json'}})).analyze(payload),'SOURCE_UNAVAILABLE',/UTF-8/);
});
test('non JSON, arrays and missing bodies never become successful data',async()=>{
 for(const r of [new Response('{}'),json([]),new Response(null,{headers:{'content-type':'application/json'}})])await refused(client(async()=>r).analyze(payload),'SOURCE_UNAVAILABLE',/JSON|object/);
});
test('declared excessive and ambiguous content lengths cancel body',async()=>{
 for(const value of ['262145','-1','NaN','1.5','999999999999999999999']){
  let cancelled=false;const stream=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});
  await refused(client(async()=>new Response(stream,{headers:{'content-type':'application/json','content-length':value}})).analyze(payload),'SOURCE_UNAVAILABLE',/length/);assert.equal(cancelled,true);
 }
});
test('streamed body limit is enforced without relying on length header',async()=>{
 let cancelled=false;const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(262145));},cancel(){cancelled=true;}});
 await refused(client(async()=>new Response(stream,{headers:{'content-type':'application/json'}})).generateNote(payload),'UNKNOWN_EXTERNAL_STATE',/exceeds/);assert.equal(cancelled,true);
});
test('read stream failure becomes bounded safe failure',async()=>{
 const stream=new ReadableStream<Uint8Array>({start(c){c.error(new Error('private stream message'));}});
 await refused(client(async()=>new Response(stream,{headers:{'content-type':'application/json'}})).analyze(payload),'SOURCE_UNAVAILABLE',/could not be completed/);
});
test('one deadline covers stalled body and cancels outstanding stream',async()=>{
 let cancelled=false;let signal:AbortSignal|undefined;const stream=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});
 const c=client(async(_u,init)=>{signal=init?.signal??undefined;return new Response(stream,{headers:{'content-type':'application/json'}});},100);
 await refused(c.generateNote(payload),'UNKNOWN_EXTERNAL_STATE',/deadline/);assert.equal(cancelled,true);assert.equal(signal?.aborted,true);
});
test('fetch ignoring abort still cannot hold the caller forever',async()=>{
 await refused(client(async()=>new Promise<Response>(()=>{}),100).analyze(payload),'SOURCE_UNAVAILABLE',/deadline/);
});
test('finished body aborts/releases request resources',async()=>{
 let signal:AbortSignal|undefined;const c=client(async(_u,init)=>{signal=init?.signal??undefined;return json({ok:true});});assert.deepEqual(await c.getReturnRecord('return-2026','tenant-1'),{ok:true});assert.equal(signal?.aborted,true);
});

test('late fetch response after timeout has its body cancelled',async()=>{
 let finish!:(response:Response)=>void;let cancelled=false;
 const promise=client(async()=>new Promise<Response>(resolve=>{finish=resolve;}),100).analyze(payload);
 await refused(promise,'SOURCE_UNAVAILABLE',/deadline/);
 finish(new Response(new ReadableStream<Uint8Array>({cancel(){cancelled=true;}}),{headers:{'content-type':'application/json'}}));
 await new Promise<void>(resolve=>setImmediate(resolve));assert.equal(cancelled,true);
});
