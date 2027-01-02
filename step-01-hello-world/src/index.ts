import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// Called for every request: a fresh server, so users never share data.
function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      description: "Greet a person by name. Use when the user asks to greet or welcome someone.",
      inputSchema: z.object({ name: z.string().min(1).describe("Name of the person to greet") }),
    },
    async ({ name }) => ({
      content: [{ type: "text", text: `Hello, ${name}! Welcome to Stockroom.` }],
    }),
  );

  server.registerTool(
    "get_time",
    {
      description: "Get the current date and time. Use when the user asks what time it is.",
      inputSchema: z.object({
        timezone: z.string().optional().describe('IANA timezone such as "Asia/Karachi". Defaults to UTC.'),
      }),
    },
    async ({ timezone = "UTC" }) => {
      try {
        const time = new Intl.DateTimeFormat("en-GB", {
          dateStyle: "full",
          timeStyle: "long",
          timeZone: timezone,
        }).format(new Date());
        return { content: [{ type: "text", text: `${time} (${timezone})` }] };
      } catch {
        return {
          content: [{ type: "text", text: `Unknown timezone "${timezone}". Use a name like "Asia/Karachi".` }],
          isError: true,
        };
      }
    },
  );

  return server;
}

// Created once; it holds no request data.
const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch: (request, env, ctx) => handler(request, env, ctx),
} satisfies ExportedHandler<Env>;
