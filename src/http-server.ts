import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { buildProtectedResourceMetadata } from "./oauth-metadata.js";
import { createAuthorizedMgrMcpHttpHandler } from "./mcp-http.js";
import { LegacyEdgeClient } from "./legacy-client.js";
import { JwksAccessTokenVerifier } from "./jwt-verifier.js";
import { ForgeStudioCatalogClient } from "./forge-catalog-client.js";
import { CodeMonsterBridgeClient } from "./code-monster-client.js";
import { ComplianceBuddyClient } from "./compliance-client.js";
import { FileComplianceReceiptSink } from "./compliance-receipts.js";

const port=Number(process.env.PORT ?? "8787");
const baseUrl=requiredUrl("MCP_PUBLIC_BASE_URL");
const publicOrigin=new URL(baseUrl).origin;
const publicHost=new URL(baseUrl).host;
const resourceAudience=new URL("/mcp",baseUrl).toString();
const resourceMetadataUrl=new URL("/.well-known/oauth-protected-resource",baseUrl).toString();
const issuer=requiredUrl("MCP_AUTH_ISSUER");
const jwksUrl=requiredUrl("MCP_JWKS_URL");
const legacyBaseUrl=requiredUrl("LEGACY_BASE_URL");
const requiredScopes=csv(process.env.MCP_REQUIRED_SCOPES ?? "tools:read");
const advertisedScopes=csv(process.env.MCP_ADVERTISED_SCOPES ?? "tools:read,tools:execute");

const verifier=new JwksAccessTokenVerifier({
  jwksUrl,
  issuer,
  audience:resourceAudience,
  tenantClaim:process.env.MCP_TENANT_CLAIM ?? "tenant_id",
  scopeClaim:process.env.MCP_SCOPE_CLAIM ?? "scope"
});
const legacy=new LegacyEdgeClient({
  baseUrl:legacyBaseUrl,
  ...(process.env.LEGACY_SERVICE_TOKEN?{bearerToken:process.env.LEGACY_SERVICE_TOKEN}:{}),
  timeoutMs:Number(process.env.LEGACY_TIMEOUT_MS ?? "15000")
});
const forgeConfigured=[process.env.MGR_FORGE_STUDIO_URL,process.env.MGR_FORGE_STUDIO_TOKEN,
                       process.env.MGR_FORGE_TENANT_ID].filter(Boolean).length;
if(forgeConfigured!==0 && forgeConfigured!==3){
  throw new Error("Forge discovery requires URL, local Studio token and permitted tenant together");
}
const forge=forgeConfigured===3?new ForgeStudioCatalogClient({
  baseUrl:process.env.MGR_FORGE_STUDIO_URL!,
  token:process.env.MGR_FORGE_STUDIO_TOKEN!
}):undefined;
// Optional private Code Monster service. No public bridge key or account token.
// The repair-stage tool intentionally has no approval resolver until an
// independent durable owner-approval authority has been connected and tested.
const codeMonsterConfigured=[process.env.MGR_CODE_MONSTER_URL,
  process.env.MGR_CODE_MONSTER_BRIDGE_SECRET_BASE64,
  process.env.MGR_CODE_MONSTER_TENANT_ID].filter(Boolean).length;
if(codeMonsterConfigured!==0 && codeMonsterConfigured!==3){
  throw new Error("Code Monster bridge requires URL, secret and allowed tenant together");
}
const codeMonster=codeMonsterConfigured===3?new CodeMonsterBridgeClient({
  baseUrl:process.env.MGR_CODE_MONSTER_URL!,
  secret:Buffer.from(process.env.MGR_CODE_MONSTER_BRIDGE_SECRET_BASE64!,"base64")
}):undefined;
// Optional Compliance Buddy bridge family: Apex -> this MCP edge -> Compliance
// Buddy. URL, bridge key and allowed tenant (the office) are configured
// together, like the other bridges; the key is a service credential and never
// enters tool arguments or logs. Every note-generation call leaves a receipt
// in the append-only JSONL sink. The note write intentionally has NO approval
// resolver here: compliance_generate_note fails closed until an independent
// durable owner-approval authority has been connected and tested (same
// posture as Code Monster repair.stage above).
const complianceConfigured=[process.env.COMPLIANCE_BUDDY_URL,
  process.env.BRIDGE_KEY,process.env.COMPLIANCE_BUDDY_TENANT_ID].filter(Boolean).length;
if(complianceConfigured!==0 && complianceConfigured!==3){
  throw new Error("Compliance Buddy bridge requires COMPLIANCE_BUDDY_URL, BRIDGE_KEY and COMPLIANCE_BUDDY_TENANT_ID together");
}
const compliance=complianceConfigured===3?new ComplianceBuddyClient({
  baseUrl:process.env.COMPLIANCE_BUDDY_URL!,
  bridgeKey:process.env.BRIDGE_KEY!,
  ...(process.env.COMPLIANCE_BUDDY_TIMEOUT_MS?{timeoutMs:Number(process.env.COMPLIANCE_BUDDY_TIMEOUT_MS)}:{})
}):undefined;
const complianceReceiptSink=compliance?new FileComplianceReceiptSink(
  process.env.COMPLIANCE_RECEIPT_PATH ?? ".local/compliance-receipts.jsonl"):undefined;
const mcp=createAuthorizedMgrMcpHttpHandler({
  verifier,
  resourceAudience,
  requiredScopes,
  resourceMetadataUrl,
  legacy,
  ...(forge?{forge,forgeAllowedTenantId:process.env.MGR_FORGE_TENANT_ID!}:{}),
  ...(codeMonster?{codeMonster,codeMonsterAllowedTenantId:process.env.MGR_CODE_MONSTER_TENANT_ID!}:{}),
  ...(compliance?{compliance,complianceAllowedTenantId:process.env.COMPLIANCE_BUDDY_TENANT_ID!,
    ...(complianceReceiptSink?{complianceReceiptSink}:{})}:{})
});
const metadata=buildProtectedResourceMetadata({
  resource:resourceAudience,
  authorizationServers:[process.env.MCP_AUTHORIZATION_SERVER ?? issuer],
  scopes:advertisedScopes,
  ...(process.env.MCP_RESOURCE_DOCUMENTATION?{documentation:process.env.MCP_RESOURCE_DOCUMENTATION}:{})
});

const server=createServer(async(req,res)=>{
  try{
    const host=req.headers.host;
    if(host && host!==publicHost){
      return json(res,421,{error:"host header does not match configured public endpoint"});
    }
    const origin=req.headers.origin;
    if(origin && origin!==publicOrigin){
      return json(res,403,{error:"origin is not allowed"});
    }

    const requestUrl=new URL(req.url ?? "/",baseUrl);
    if(requestUrl.pathname==="/healthz"){
      return json(res,200,{ok:true,service:"mgr-api-mcp"});
    }
    if(requestUrl.pathname==="/.well-known/oauth-protected-resource"){
      return json(res,200,metadata);
    }
    if(requestUrl.pathname!=="/mcp"){
      return json(res,404,{error:"not found"});
    }

    const body=await readBody(req,1_048_576);
    const headers=new Headers();
    for(const [name,value] of Object.entries(req.headers)){
      if(Array.isArray(value)) value.forEach(item=>headers.append(name,item));
      else if(value!==undefined) headers.set(name,value);
    }
    const init:RequestInit={
      method:req.method ?? "GET",
      headers
    };
    if(body.length) init.body=new Uint8Array(body);
    const request=new Request(requestUrl,init);
    const response=await mcp.fetch(request);
    res.statusCode=response.status;
    response.headers.forEach((value,name)=>res.setHeader(name,value));
    if(!response.body){
      res.end();
      return;
    }
    Readable.fromWeb(response.body as any).pipe(res);
  }catch(error){
    const message=error instanceof Error?error.message:String(error);
    json(res,message==="request body too large"?413:500,{error:message});
  }
});

server.listen(port,"0.0.0.0",()=>{
  console.log(JSON.stringify({event:"mgr_api_mcp_listening",port,resourceAudience}));
});

async function shutdown(signal:string){
  console.log(JSON.stringify({event:"mgr_api_mcp_shutdown",signal}));
  await mcp.close();
  server.close(()=>process.exit(0));
  setTimeout(()=>process.exit(1),10_000).unref();
}
process.on("SIGTERM",()=>void shutdown("SIGTERM"));
process.on("SIGINT",()=>void shutdown("SIGINT"));

function requiredUrl(name:string):string{
  const value=process.env[name];
  if(!value) throw new Error(`${name} is required`);
  return new URL(value).toString();
}
function csv(value:string):string[]{
  return value.split(",").map(item=>item.trim()).filter(Boolean);
}
function json(res:ServerResponse,status:number,body:unknown){
  res.statusCode=status;
  res.setHeader("content-type","application/json");
  res.end(JSON.stringify(body));
}
async function readBody(req:IncomingMessage,maxBytes:number):Promise<Buffer>{
  const chunks:Buffer[]=[];
  let size=0;
  for await(const chunk of req){
    const buffer=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
    size+=buffer.length;
    if(size>maxBytes) throw new Error("request body too large");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}
