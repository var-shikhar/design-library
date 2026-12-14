import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createRuntime } from '#core/bootstrap.ts';
import { ANONYMOUS } from '#core/context.ts';
import { apiKeyActor } from '#core/services/auth.ts';
import { createMcpServer } from './tools.ts';

/**
 * The MCP server over stdio, for agents that launch it as a local process.
 * It reads with the role of DIL_MCP_API_KEY, or as an anonymous reader when public reading is on.
 * Nothing is written to stdout except the protocol itself.
 */
const rt = createRuntime();
const key = process.env.DIL_MCP_API_KEY;
const actor = key ? await apiKeyActor(rt.ctx(), key) : rt.config.publicRead ? ANONYMOUS : null;
if (!actor) {
  console.error(key ? 'DIL_MCP_API_KEY is not valid or was revoked' : 'Public reading is off: set DIL_MCP_API_KEY to an API key');
  await rt.close();
  process.exit(1);
}
const server = createMcpServer(rt.ctx(actor));
await server.connect(new StdioServerTransport());
console.error(`[mcp] Agent Design Library ready (${actor.role})`);
const stop = async () => { await server.close(); await rt.close(); process.exit(0); };
process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());
