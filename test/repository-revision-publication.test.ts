import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,realpathSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,dirname,basename} from 'node:path';import {execFileSync} from 'node:child_process';
import {createRepositoryManuals} from '../src/repository-manuals.mjs';import {RepositoryReadGateway} from '../src/repository-read-tools.js';
test('revision publication refuses a commit that changed during its await boundary',async t=>{
 const home=mkdtempSync(join(tmpdir(),'revision-race-review-'));t.after(()=>{assert.equal(dirname(realpathSync(home)),realpathSync(tmpdir()));assert.ok(basename(home).startsWith('revision-race-review-'));rmSync(home,{recursive:true,force:true});});
 const git=(...args:string[])=>execFileSync('git',['-C',home,...args],{stdio:'pipe',windowsHide:true}).toString().trim();git('init');git('config','user.name','Owned review');git('config','user.email','review@example.invalid');git('config','core.autocrlf','false');writeFileSync(join(home,'README.md'),'v1');git('add','.');git('commit','-m','v1');
 const manuals=createRepositoryManuals({source:home}),old=git('rev-parse','HEAD'),tools=new Map<string,any>();
 const auth={tenantId:'t',actorId:'a',audience:'https://review.invalid',scopes:['tools:read','repositories:read'],expiresAt:Date.now()+60000};
 const g=new RepositoryReadGateway({bindings:[],assertCurrent:()=>{},manuals:{bindings:[{project:'source',root:manuals.project('source').root,tenantId:'t',actorId:'a'}],project:manuals.project,read:manuals.read,observe:manuals.observe}});
 g.register({registerTool:(n:any,_d:any,h:any)=>tools.set(n,h)} as any,auth,auth.audience);
 const pending=tools.get('mgr_repository_revision')({project:'source'}); // observed v1; handler now yields at await
 writeFileSync(join(home,'README.md'),'v2');git('add','.');git('commit','-m','v2');const current=git('rev-parse','HEAD');assert.notEqual(current,old);
 const response=await pending;
 assert.equal(response.isError,true,'changed committed identity must be unavailable, never relabeled current');
 assert.doesNotMatch(response.content[0].text,new RegExp(old+'|'+current));
});

function publicationFixture(final:(control:{revoke:()=>void})=>unknown){
 let active=true,reads=0;
 const tools=new Map<string,any>(),auth={tenantId:'t',actorId:'a',audience:'https://review.invalid',scopes:['tools:read','repositories:read'],expiresAt:Date.now()+60000};
 const value={project:'source',kind:'repository-revision',sourceCommit:'a'.repeat(40)};
 new RepositoryReadGateway({bindings:[],assertCurrent:()=>{if(!active)throw Error('withdrawn');},manuals:{bindings:[{project:'source',root:'C:/owned-fixture',tenantId:'t',actorId:'a'}],project:id=>({id,root:'C:/owned-fixture'}),read:()=>{throw Error('must not read content');},observe:()=>++reads===1?Promise.resolve(value):final({revoke:()=>{active=false;}})}}).register({registerTool:(name:any,_definition:any,handler:any)=>tools.set(name,handler)}as any,auth,auth.audience);
 return{call:()=>tools.get('mgr_repository_revision')({project:'source'}),value,get reads(){return reads;}};
}

test('stable synchronous publication proof retains the observed committed identity',async()=>{
 const f=publicationFixture(()=>({project:'source',kind:'repository-revision',sourceCommit:'a'.repeat(40)})),response=await f.call();
 assert.notEqual(response.isError,true);assert.equal(JSON.parse(response.content[0].text).sourceCommit,f.value.sourceCommit);assert.equal(f.reads,2);
});

test('changed or foreign final observations withhold the earlier identity',async()=>{
 for(const value of [{project:'source',kind:'repository-revision',sourceCommit:'b'.repeat(40)},{project:'foreign',kind:'repository-revision',sourceCommit:'a'.repeat(40)},{project:'source',kind:'other',sourceCommit:'a'.repeat(40)},null]){
  const f=publicationFixture(()=>value);assert.equal((await f.call()).isError,true);
 }
});

test('an asynchronous final proof cannot introduce another unchecked publication handoff',async()=>{
 for(const final of [()=>Promise.resolve({project:'source',kind:'repository-revision',sourceCommit:'a'.repeat(40)}),()=>Promise.reject(Error('fixture-final-rejection')),()=>({then(){throw Error('then must not be called');}})]){
  const f=publicationFixture(final);assert.equal((await f.call()).isError,true);
 }
 await new Promise(resolve=>setImmediate(resolve));
});

test('authority withdrawal during final observation still withholds its result',async()=>{
 const f=publicationFixture(({revoke})=>{revoke();return{project:'source',kind:'repository-revision',sourceCommit:'a'.repeat(40)};});assert.equal((await f.call()).isError,true);
});
