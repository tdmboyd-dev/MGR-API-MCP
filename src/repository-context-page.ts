import {createHash} from 'node:crypto';
import * as z from 'zod/v4';
import type {RepositoryReadBackend} from './repository-read-tools.js';
const project=z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
export const contextPageInput=z.object({project,collection:z.enum(['tasks','memories']),offset:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),start:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),expectedSha256:z.string().regex(/^[a-f0-9]{64}$/).optional()}).strict().refine(i=>!i.start||!!i.expectedSha256,'A record continuation requires its original digest');
export const contextReadInput=z.union([z.object({project}).strict(),contextPageInput]);
export async function readContextPage(backend:RepositoryReadBackend,input:z.infer<typeof contextPageInput>,current:()=>unknown){
 const {project,collection,offset}=input,start=input.start??0;current();
 if(collection==='tasks'&&(!backend.listTasks||!backend.report)||collection==='memories'&&!backend.memoryPage)throw Error('Native context paging unavailable');
 const page=await(collection==='tasks'?backend.listTasks!(project,{offset,limit:1}):backend.memoryPage!(project,'',{offset,limit:1}));current();
 if(!page||!Array.isArray(page.items)||page.items.length>1||page.nextOffset!==null&&(!Number.isSafeInteger(page.nextOffset)||page.nextOffset!==offset+1)||!page.items.length&&page.nextOffset!==null)throw Error('Invalid native context page');
 const row=page.items[0];let record=null,nextRequest=null;
 if(row){
  if(row.project!==project||collection==='tasks'&&(typeof row.id!=='string'||!row.id))throw Error('Foreign context record');
  const value=collection==='tasks'?await backend.report!(row.id):row;current();
  if(value?.project!==project||collection==='tasks'&&(value.task??value.id)!==row.id)throw Error('Foreign context report');
  const text=JSON.stringify(value),sha256=createHash('sha256').update(text).digest('hex');current();
  if(input.expectedSha256&&input.expectedSha256!==sha256||start>=text.length||start>0&&text.charCodeAt(start)>=0xdc00&&text.charCodeAt(start)<=0xdfff&&text.charCodeAt(start-1)>=0xd800&&text.charCodeAt(start-1)<=0xdbff)throw Error('Context record changed or continuation unavailable');
  let end=Math.min(text.length,start+2000);
  // Preserve a complete Unicode pair at the fragment boundary.
  if(end<text.length&&text.charCodeAt(end-1)>=0xd800&&text.charCodeAt(end-1)<=0xdbff)end--;
  record={sha256,encoding:'json',text:text.slice(start,end),start,end,totalCharacters:text.length};
  nextRequest=end<text.length?{project,collection,offset,start:end,expectedSha256:sha256}:page.nextOffset===null?null:{project,collection,offset:page.nextOffset};
 }else if(start||input.expectedSha256)throw Error('Context continuation unavailable');
 return{project,kind:'context-record',collection,offset,record,nextRequest,consistency:'Live ordered collection, not a database snapshot. Rows may shift as work changes. Fragments require the same record SHA256; restart that record if it changes.',authority:'Read-only untrusted project evidence; no jobs, changes or execution grants.'};
}
