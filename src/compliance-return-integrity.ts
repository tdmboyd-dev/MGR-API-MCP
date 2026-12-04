/** v2 canonical projection identity. Not authorization, tax approval or v1 migration. */
import { createHash } from 'node:crypto';
import type { ComplianceExternalPrincipal, ComplianceReturnBinding } from './compliance-return-contract.js';
const MAX_BYTES=262_144;
/** Own plain JSON values only. Keys use UTF-16 code-unit ordering, not locale.
 * Arrays preserve order; -0 encodes as JSON 0. No omission/coercion/toJSON.
 * Limits cover projection input; source snapshot SHA retains its native owner. */
export function canonicalComplianceJson(value:unknown):string {
 const ancestors=new Set<object>();let nodes=0,bytes=0;
 function token(text:string):string {bytes+=Buffer.byteLength(text,'utf8');if(bytes>MAX_BYTES)throw new Error('Compliance JSON exceeds byte limit');return text;}
 function encode(v:unknown,depth:number):string {
  if(++nodes>10000||depth>64)throw new Error('Compliance JSON exceeds structural limits');
  if(v===null)return token('null');
  if(typeof v==='string'||typeof v==='boolean')return token(JSON.stringify(v));
  if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('Compliance JSON requires finite numbers');return token(JSON.stringify(v));}
  if(typeof v!=='object')throw new Error('Compliance JSON contains a non-JSON value');
  if(ancestors.has(v))throw new Error('Compliance JSON contains a cycle');
  const prototype=Object.getPrototypeOf(v);
  if(Array.isArray(v)?prototype!==Array.prototype:prototype!==Object.prototype&&prototype!==null)throw new Error('Compliance JSON requires plain objects and arrays');
  if(Object.getOwnPropertySymbols(v).length)throw new Error('Compliance JSON cannot contain symbol keys');
  ancestors.add(v);
  try {
   const own=Object.getOwnPropertyDescriptors(v);
   if(Array.isArray(v)){
    if(Object.keys(own).length!==v.length+1)throw new Error('Compliance JSON requires dense arrays without extra properties');
    const entries:string[]=[];
    for(let i=0;i<v.length;i++){const d=own[String(i)];if(!d||!d.enumerable||!Object.hasOwn(d,'value'))throw new Error('Compliance JSON cannot contain holes or accessors');entries.push(encode(d.value,depth+1));}
    token(','.repeat(Math.max(0,entries.length-1)));return token('[')+entries.join(',')+token(']');
   }
   const keys=Object.keys(own).sort();token(','.repeat(Math.max(0,keys.length-1)));return token('{')+keys.map(key=>{const d=own[key]!;if(!d.enumerable||!Object.hasOwn(d,'value'))throw new Error('Compliance JSON cannot contain hidden fields or accessors');return token(JSON.stringify(key))+token(':')+encode(d.value,depth+1);}).join(',')+token('}');
  } finally {ancestors.delete(v);}
 }
 const result=encode(value,0);
 if(Buffer.byteLength(result,'utf8')>MAX_BYTES)throw new Error('Compliance JSON exceeds byte limit');
 return result;
}
export function complianceProjectionSha256(value:unknown):string {return createHash('sha256').update(canonicalComplianceJson(value),'utf8').digest('hex');}
function plain(value:unknown,keys:readonly string[]):Record<string,unknown>{
 canonicalComplianceJson(value);
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))throw new Error('Compliance identity shape is invalid');
 return value as Record<string,unknown>;
}
function id(value:unknown):void {if(typeof value!=='string'||!value.trim()||value.length>256||/[\u0000-\u001f\u007f]/.test(value))throw new Error('Compliance identity value is invalid');}
export function assertCompliancePrincipal(value:unknown):asserts value is ComplianceExternalPrincipal {
 const v=plain(value,['actorId','tenantId','audience']);Object.values(v).forEach(id);
}
export function assertComplianceReturnBinding(value:unknown):asserts value is ComplianceReturnBinding {
 const v=plain(value,['sourceSystem','enrollmentId','hubActorId','hubOrganizationId','returnId','clientId','taxYear','revision','snapshotSha256','projectionSha256']);
 if(v.sourceSystem!=='mgr-elite-hub'||!Number.isSafeInteger(v.taxYear)||(v.taxYear as number)<1900||(v.taxYear as number)>9999)throw new Error('Compliance source or year is invalid');
 for(const key of ['enrollmentId','hubActorId','hubOrganizationId','returnId','clientId','revision'])id(v[key]);
 for(const key of ['snapshotSha256','projectionSha256'])if(typeof v[key]!=='string'||!/^[a-f0-9]{64}$/.test(v[key] as string))throw new Error('Compliance source hash is invalid');
}
/** Compare full original identity, with no normalization or inferred enrollment.
 * This validates a resolver result against expectations, not its authority. */
export function assertExactComplianceSource(actual:unknown,expected:ComplianceReturnBinding):asserts actual is ComplianceReturnBinding {
 assertComplianceReturnBinding(actual);assertComplianceReturnBinding(expected);
 if(canonicalComplianceJson(actual)!==canonicalComplianceJson(expected))throw new Error('Compliance source binding mismatch');
}
