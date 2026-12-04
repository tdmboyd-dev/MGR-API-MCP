import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {canonicalComplianceJson,complianceProjectionSha256,assertCompliancePrincipal,assertComplianceReturnBinding,assertExactComplianceSource} from '../src/compliance-return-integrity.js';
const vectors=JSON.parse(readFileSync(new URL('../docs/contracts/compliance-canonical-v2-vectors.json',import.meta.url),'utf8')) as {canonical:string,sha256:string}[];
for(const [i,v] of vectors.entries())test('independent canonical text/SHA vector '+i,()=>{assert.equal(canonicalComplianceJson(JSON.parse(v.canonical)),v.canonical);assert.equal(complianceProjectionSha256(JSON.parse(v.canonical)),v.sha256);});
test('object insertion order is irrelevant but array order/opaque spelling are exact',()=>{
 assert.equal(complianceProjectionSha256({b:2,a:1}),complianceProjectionSha256({a:1,b:2}));assert.notEqual(complianceProjectionSha256([1,2]),complianceProjectionSha256([2,1]));assert.notEqual(complianceProjectionSha256('a/b'),complianceProjectionSha256('a_b'));assert.notEqual(complianceProjectionSha256('é'),complianceProjectionSha256('e\u0301'));
});
test('negative zero uses JSON zero; null/false/zero remain different',()=>{assert.equal(canonicalComplianceJson(-0),'0');assert.equal(new Set([null,false,0].map(complianceProjectionSha256)).size,3);});
for(const value of [undefined,NaN,Infinity,-Infinity,1n,()=>{},Symbol('x'),new Date(),new Map(),new Set(),new Uint8Array(1)])test('non JSON source refused '+String(value),()=>{assert.throws(()=>canonicalComplianceJson(value));});
test('accessors are rejected without invoking them and hidden/symbol keys are refused',()=>{
 let read=false;const getter=Object.defineProperty({},'x',{enumerable:true,get(){read=true;return 1;}});assert.throws(()=>canonicalComplianceJson(getter));assert.equal(read,false);assert.throws(()=>canonicalComplianceJson(Object.defineProperty({},'x',{value:1})));assert.throws(()=>canonicalComplianceJson({[Symbol('x')]:1}));
});
test('dense array only; inherited/extra/accessor elements refused',()=>{
 const extra=Object.assign([1],{x:1});const getter=Object.defineProperty([1],'0',{get(){throw Error('must not run');}});for(const v of [Array(1),extra,getter,Object.setPrototypeOf([1],null)])assert.throws(()=>canonicalComplianceJson(v));
});
test('cycles refused while repeated non cyclic source values remain valid',()=>{const x:{self?:unknown}={};x.self=x;assert.throws(()=>canonicalComplianceJson(x));const shared={x:1};assert.equal(canonicalComplianceJson([shared,shared]),'[{"x":1},{"x":1}]');});
test('structural/depth/byte limits; exact byte boundary includes JSON quotes',()=>{
 assert.equal(Buffer.byteLength(canonicalComplianceJson('a'.repeat(262142)),'utf8'),262144);assert.throws(()=>canonicalComplianceJson('a'.repeat(262143)));assert.throws(()=>canonicalComplianceJson('é'.repeat(131072)));assert.throws(()=>canonicalComplianceJson(Array.from({length:10001},()=>0)));let deep:unknown=0;for(let i=0;i<65;i++)deep=[deep];assert.throws(()=>canonicalComplianceJson(deep));
});
const binding={sourceSystem:'mgr-elite-hub' as const,enrollmentId:'enrollment-1',hubActorId:'hub-actor',hubOrganizationId:'org-1',returnId:'return-1',clientId:'client-1',taxYear:2026,revision:'revision-1',snapshotSha256:'a'.repeat(64),projectionSha256:'b'.repeat(64)};
test('exact binding allows reordered JSON but every changed identity/hash refuses',()=>{assertExactComplianceSource(JSON.parse(JSON.stringify(binding)),binding);for(const k of Object.keys(binding)){const changed={...binding,[k]:k==='taxYear'?2025:'changed'};assert.throws(()=>assertExactComplianceSource(changed,binding));}});
test('missing/extra/source-year/hash malformed binding refuses',()=>{for(const v of [{...binding,approved:true},{...binding,taxYear:2026.5},{...binding,projectionSha256:'B'.repeat(64)},{...binding,clientId:undefined},{...binding,revision:''},{...binding,hubActorId:'a\nb'}])assert.throws(()=>assertComplianceReturnBinding(v));});
test('principal is explicit exact authority identity, never inferred',()=>{assertCompliancePrincipal({actorId:'actor',tenantId:'tenant',audience:'https://api.example/mcp'});for(const v of [{actorId:'actor',tenantId:'tenant'},{actorId:' ',tenantId:'tenant',audience:'x'},{actorId:'actor',tenantId:'tenant',audience:'x',email:'x@example.com'}])assert.throws(()=>assertCompliancePrincipal(v));});
