/**
 * Streamable HTTP endpoint (/api/mcp): stateless, no auth, read-only. Each
 * request gets its own server instance from the factory; responses are plain
 * JSON (no SSE), which suits serverless hosting. CORS is open so browser-based
 * MCP clients can call it.
 */
import { createMcpHandler, type McpHttpHandler } from "@modelcontextprotocol/server";
import type { HngData } from "@/lib/hng/dataset";
import { createHngServer, type ServerDeps } from "./server";

export const MCP_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
} as const;

export function createHngMcpHandler(data: () => Promise<HngData>, deps?: ServerDeps): McpHttpHandler {
  return createMcpHandler(async () => createHngServer(await data(), deps), { responseMode: "json" });
}

/** Run the MCP handler and add the CORS headers to whatever it answers. */
export async function serveMcp(handler: McpHttpHandler, request: Request): Promise<Response> {
  const res = await handler.fetch(request);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(MCP_CORS_HEADERS)) headers.set(k, v);
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export function mcpOptions(): Response {
  return new Response(null, { status: 204, headers: MCP_CORS_HEADERS });
}
