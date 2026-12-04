import { createMcpHandler } from "@modelcontextprotocol/server";
import { createMgrMcpServer } from "./mcp-server.js";
import { authorizeMcpRequest, type AccessTokenVerifier, type McpAuthResult } from "./http-auth.js";
import type { LegacyEdgeClient } from "./legacy-client.js";
import type { CreationOSClient } from "./creation-client.js";
import type { ForgeCatalogClient } from "./forge-catalog-client.js";
import type { CodeMonsterBridgeClient } from "./code-monster-client.js";
import type { CodeMonsterApprovalResolver } from "./code-monster-mcp-tools.js";
import type { ComplianceBuddyClient } from "./compliance-client.js";
import type { ComplianceApprovalResolver } from "./compliance-mcp-tools.js";
import type { ComplianceReceiptSink } from "./compliance-receipts.js";

export interface AuthorizedMgrMcpHttpOptions {
  verifier:AccessTokenVerifier;
  resourceAudience:string;
  requiredScopes:string[];
  resourceMetadataUrl:string;
  legacy:LegacyEdgeClient;
  creation?:CreationOSClient;
  forge?:ForgeCatalogClient;
  forgeAllowedTenantId?:string;
  codeMonster?:CodeMonsterBridgeClient;
  codeMonsterAllowedTenantId?:string;
  codeMonsterApprovalResolver?:CodeMonsterApprovalResolver;
  compliance?:ComplianceBuddyClient;
  complianceAllowedTenantId?:string;
  complianceApprovalResolver?:ComplianceApprovalResolver;
  complianceReceiptSink?:ComplianceReceiptSink;
}

export async function authorizeAndBindMcpRequest(
  request:Request,
  options:Omit<AuthorizedMgrMcpHttpOptions,"legacy">
):Promise<McpAuthResult>{
  const authorization=request.headers.get("authorization") ?? undefined;
  return authorizeMcpRequest({
    ...(authorization ? {authorizationHeader:authorization} : {}),
    verifier:options.verifier,
    resourceAudience:options.resourceAudience,
    requiredScopes:options.requiredScopes,
    resourceMetadataUrl:options.resourceMetadataUrl
  });
}

/**
 * Unauthenticated factory retained for local/stdin-compatible development and
 * protocol tests. Do not expose this factory as a public remote endpoint.
 */
export function createMgrMcpHttpHandler() {
  return createMcpHandler(() => createMgrMcpServer());
}

/**
 * Production-facing remote MCP factory.
 *
 * It authenticates before constructing the MCP server and binds the verified
 * actor/tenant identity into the Legacy tool layer. Tool arguments cannot
 * replace the authenticated identity.
 */
export function createAuthorizedMgrMcpHttpHandler(options:AuthorizedMgrMcpHttpOptions){
  const activeHandlers=new Set<ReturnType<typeof createMcpHandler>>();

  return {
    async fetch(request:Request):Promise<Response>{
      const authResult=await authorizeAndBindMcpRequest(request,options);
      if(!authResult.ok){
        return new Response(JSON.stringify({error:authResult.error}),{
          status:authResult.status,
          headers:{
            "content-type":"application/json",
            ...authResult.headers
          }
        });
      }

      const serverOptions:{
        legacy:{
          auth:typeof authResult.auth;
          resourceAudience:string;
          legacy:LegacyEdgeClient;
        };
        creation?:{
          auth:typeof authResult.auth;
          resourceAudience:string;
          creation:CreationOSClient;
        };
        forge?:{
          auth:typeof authResult.auth;
          resourceAudience:string;
          forge:ForgeCatalogClient;
          allowedTenantId:string;
        };
        codeMonster?:{
          auth:typeof authResult.auth;
          resourceAudience:string;
          allowedTenantId:string;
          codeMonster:CodeMonsterBridgeClient;
          approvalResolver?:CodeMonsterApprovalResolver;
        };
        compliance?:{
          auth:typeof authResult.auth;
          resourceAudience:string;
          allowedTenantId:string;
          compliance:ComplianceBuddyClient;
          approvalResolver?:ComplianceApprovalResolver;
          receiptSink?:ComplianceReceiptSink;
        };
      }={
        legacy:{
          auth:authResult.auth,
          resourceAudience:options.resourceAudience,
          legacy:options.legacy
        }
      };
      if(options.creation){
        serverOptions.creation={
          auth:authResult.auth,
          resourceAudience:options.resourceAudience,
          creation:options.creation
        };
      }
      if(options.forge && options.forgeAllowedTenantId){
        serverOptions.forge={
          auth:authResult.auth,
          resourceAudience:options.resourceAudience,
          forge:options.forge,
          allowedTenantId:options.forgeAllowedTenantId
        };
      }
      if(options.codeMonster && options.codeMonsterAllowedTenantId){
        serverOptions.codeMonster={
          auth:authResult.auth,
          resourceAudience:options.resourceAudience,
          codeMonster:options.codeMonster,
          allowedTenantId:options.codeMonsterAllowedTenantId,
          ...(options.codeMonsterApprovalResolver?{approvalResolver:options.codeMonsterApprovalResolver}:{})
        };
      }
      if(options.compliance && options.complianceAllowedTenantId){
        serverOptions.compliance={
          auth:authResult.auth,
          resourceAudience:options.resourceAudience,
          compliance:options.compliance,
          allowedTenantId:options.complianceAllowedTenantId,
          ...(options.complianceApprovalResolver?{approvalResolver:options.complianceApprovalResolver}:{}),
          ...(options.complianceReceiptSink?{receiptSink:options.complianceReceiptSink}:{})
        };
      }
      const handler=createMcpHandler(()=>createMgrMcpServer(serverOptions));
      activeHandlers.add(handler);
      try{
        return await handler.fetch(request);
      }finally{
        await handler.close();
        activeHandlers.delete(handler);
      }
    },

    async close():Promise<void>{
      await Promise.all([...activeHandlers].map(handler=>handler.close()));
      activeHandlers.clear();
    }
  };
}

export const mgrMcpHttpHandler = createMgrMcpHttpHandler();
