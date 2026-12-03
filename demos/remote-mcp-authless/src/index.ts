import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

function createServer() {
  const server = new McpServer({
    name: "Free AI Model",
    version: "1.0.0",
  });

  server.registerTool(
    "ask_free_model",
    {
      description: "Ask the Cloudflare GLM-4.7-Flash AI model a question.",
      inputSchema: z.object({
        question: z.string().min(1).max(4000),
      }),
    },
    async ({ question }) => {
      try {
        const result = await env.AI.run(
          "@cf/zai-org/glm-4.7-flash",
          {
            messages: [
              {
                role: "system",
                content: "You are a helpful assistant. Reply in Indonesian when the user writes in Indonesian.",
              },
              {
                role: "user",
                content: question,
              },
            ],
          },
        );

        return {
          content: [
            {
              type: "text",
              text: result.response ?? JSON.stringify(result),
            },
          ],
        };
      } catch (error) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Workers AI error: ${String(error)}`,
            },
          ],
        };
      }
    },
  );

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request: Request, workerEnv: Env, ctx: ExecutionContext) {
    return handler(request, workerEnv, ctx);
  },
} satisfies ExportedHandler<Env>;
