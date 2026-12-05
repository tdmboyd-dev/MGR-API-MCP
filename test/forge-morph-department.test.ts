import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DepartmentGateway,departmentCommand} from '../src/department-gateway.js';
import {forgeDepartmentDigest} from '../src/forge-department.js';
import {ForgeStudioCatalogClient} from '../src/forge-catalog-client.js';
import {forgeTriangleGlb} from './fixtures/forge-glb.js';

const bytes=forgeTriangleGlb(),sha=createHash('sha256').update(bytes).digest('hex');
const command={operation:'forge.morph.create',requestId:'owned-morph-result-001',input:{workspaceId:'studio',sourceKind:'reconstruction',sourceRequestId:'owned-morph-source-001',expectedSha256:sha,morph:{width:1.25,bend_degrees:-12.5}}};
function fixture(){
 const calls:any[]=[];let change:any={},sourceChange:any={};
 const client:any={search:async()=>({}),resolveMorphSource:async(input:any)=>{calls.push(['source',input]);return{sha256:sha,bytes:bytes.length,blobBase64:bytes.toString('base64'),mimeType:'model/gltf-binary',...sourceChange};},
  verifyRequest:async(input:any)=>{calls.push(['verify',input]);return{request_id:input.input.requestId,request_kind:input.kind,input_verified:true,input_fingerprint:'b'.repeat(64),job_id:'c'.repeat(24),status:'MATERIALIZED',asset_sha256:sha,asset_bytes:bytes.length,...change};},
  createMorph:async(input:any)=>{calls.push(['create',input]);return{};},readArtifact:async()=>({sha256:sha,bytes:bytes.length,blobBase64:bytes.toString('base64'),mimeType:'model/gltf-binary'})};
 for(const method of ['createWorld','createCreature','createBiome','startHumanLipSync','createComposition'])client[method]=async()=>{throw Error('unrelated creation forbidden');};
 const gateway=new DepartmentGateway({tenantId:'tenant',actorId:'owner',forge:{workspaceId:'studio',client}});
 return{gateway,client,calls,set change(value:any){change=value;},set sourceChange(value:any){sourceChange=value;}};
}
test('morph department resolves source references and binds exact native input and artifact',async()=>{
 const f=fixture(),parsed=departmentCommand.parse(command);const result=await f.gateway.execute(parsed);
 assert.equal(result.status,'SUCCEEDED');assert.equal(result.nativeKind,'morph');assert.equal(result.commandSha256,forgeDepartmentDigest(parsed as any,'tenant','owner'));
 assert.deepEqual(f.calls[0],['source',{kind:'reconstruction',requestId:command.input.sourceRequestId,expectedSha256:sha}]);
 const create=f.calls.find(call=>call[0]==='create')[1];assert.deepEqual(create,{requestId:command.requestId,glbBase64:bytes.toString('base64'),expectedSha256:sha,morph:command.input.morph});
 const artifact=await f.gateway.artifact(parsed);assert.deepEqual(Buffer.from(artifact.contentBase64,'base64'),bytes);assert.equal(f.calls.filter(call=>call[0]==='create').length,1);
});
test('morph preparation resolves and verifies without creating a job',async()=>{
 const f=fixture();f.change={status:'NOT_FOUND',input_verified:false,job_id:undefined,input_fingerprint:undefined};const value=await f.gateway.prepare(departmentCommand.parse(command));
 assert.equal(value.prepared,true);assert.equal(value.sideEffects,false);assert.equal(value.requestExists,false);assert.equal(f.calls.some(call=>call[0]==='create'),false);
});
test('morph commands reject arbitrary paths, blobs, source kinds and unbounded parameters',()=>{
 for(const input of [{...command.input,sourceKind:'file'},{...command.input,glbBase64:bytes.toString('base64')},{...command.input,path:'C:/private.glb'},{...command.input,morph:{width:99}},{...command.input,morph:null}])assert.equal(departmentCommand.safeParse({...command,input}).success,false);
});
test('morph source digest and withdrawn dispatch authority prevent native creation',async()=>{
 const f=fixture();f.sourceChange={sha256:'f'.repeat(64)};await assert.rejects(f.gateway.execute(departmentCommand.parse(command)));assert.equal(f.calls.some(call=>call[0]==='create'),false);
 const other=fixture();await assert.rejects(other.gateway.execute(departmentCommand.parse(command),()=>{throw Error('withdrawn');}),/withdrawn/);assert.equal(other.calls.some(call=>call[0]==='create'),false);
});
test('morph status cannot promote missing native identity or changed output bytes',async()=>{
 for(const change of [{request_kind:'uv'},{request_id:'another-morph-result'},{input_verified:false},{asset_sha256:'a'.repeat(64)},{asset_bytes:bytes.length+1}]){
  const f=fixture();f.change=change;await assert.rejects(f.gateway.status(departmentCommand.parse(command)));assert.equal(f.calls.some(call=>call[0]==='create'),false);
 }
});
test('saved morph sources use their native kind-specific digest and read-only routes',async()=>{
 const fields:any={world:['world_sha256','world_bytes'],creature:['creature_sha256','creature_bytes'],biome:['biome_sha256','biome_bytes'],human:['human_sha256','human_bytes'],composed:['combined_world_sha256','combined_bytes'],reconstruction:['asset_sha256','asset_bytes'],morph:['asset_sha256','asset_bytes'],uv:['asset_sha256','asset_bytes']};
 for(const kind of Object.keys(fields)){
  const sent:string[]=[];const client=new ForgeStudioCatalogClient({baseUrl:'http://127.0.0.1:8123',token:'fixture-only',transport:async(url,init)=>{
   const path=new URL(String(url)).pathname;sent.push(path);if(path.startsWith('/files/'))return new Response(bytes);
   const value=JSON.parse(String(init?.body));assert.deepEqual(value,{kind,request_id:command.input.sourceRequestId});return Response.json({status:'MATERIALIZED',request_id:value.request_id,job_id:'c'.repeat(24),[fields[kind][0]]:sha,[fields[kind][1]]:bytes.length});
  }});
  const proof=await client.resolveMorphSource({kind:kind as any,requestId:command.input.sourceRequestId,expectedSha256:sha});assert.equal(proof.sha256,sha);assert.equal(sent.length,2);assert.equal(sent[0],'/api/saved-job-reopen');
 }
});
