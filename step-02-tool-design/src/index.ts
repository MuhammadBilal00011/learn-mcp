import { env } from "cloudflare:workers";
import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

type Note = { title: string; body: string; createdAt: string };

const id = z.string().uuid().describe("Note id, as returned by list_notes or create_note");
const summary = z.object({ id: z.string(), title: z.string() });

// A problem the model can read and fix, instead of a crash.
const fail = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });
const notFound = (noteId: string) => fail(`No note with id ${noteId}. Call list_notes to see the ids that exist.`);

function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-02", version: "0.1.0" });

  server.registerTool(
    "list_notes",
    {
      description: "List saved notes with their ids and titles. Use to see or find notes.",
      inputSchema: z.object({
        cursor: z.string().optional().describe("nextCursor from the previous page"),
      }),
      outputSchema: z.object({ notes: z.array(summary), nextCursor: z.string().optional() }),
      annotations: { readOnlyHint: true },
    },
    async ({ cursor }) => {
      const page = await env.NOTES.list<{ title: string }>({ limit: 50, cursor });
      const notes = page.keys.map((k) => ({ id: k.name, title: k.metadata?.title ?? "(untitled)" }));
      const nextCursor = page.list_complete ? undefined : page.cursor;
      const text = notes.length ? notes.map((n) => `${n.title} (${n.id})`).join("\n") : "No notes yet.";
      return { content: [{ type: "text", text }], structuredContent: { notes, nextCursor } };
    },
  );

  server.registerTool(
    "get_note",
    {
      description: "Read one note's full text. Use after list_notes to get the id.",
      inputSchema: z.object({ id }),
      outputSchema: z.object({ id: z.string(), title: z.string(), body: z.string(), createdAt: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const note = await env.NOTES.get<Note>(id, "json");
      if (!note) return notFound(id);
      return {
        content: [{ type: "text", text: `${note.title}\n\n${note.body}` }],
        structuredContent: { id, ...note },
      };
    },
  );

  server.registerTool(
    "create_note",
    {
      description: "Save a new note. Use when the user asks to write down or remember something.",
      inputSchema: z.object({
        title: z.string().trim().min(1).max(100).describe("Short title"),
        body: z.string().min(1).max(5000).describe("Text of the note"),
      }),
      outputSchema: summary,
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ title, body }) => {
      const noteId = crypto.randomUUID();
      const note: Note = { title, body, createdAt: new Date().toISOString() };
      await env.NOTES.put(noteId, JSON.stringify(note), { metadata: { title } });
      return {
        content: [{ type: "text", text: `Saved note "${title}" (${noteId}).` }],
        structuredContent: { id: noteId, title },
      };
    },
  );

  server.registerTool(
    "delete_note",
    {
      description: "Permanently delete a note. Use only when the user asks to delete or remove a note.",
      inputSchema: z.object({ id }),
      outputSchema: z.object({ id: z.string(), deleted: z.boolean() }),
      annotations: { readOnlyHint: false, destructiveHint: true },
    },
    async ({ id }) => {
      if (!(await env.NOTES.get(id))) return notFound(id);
      await env.NOTES.delete(id);
      return {
        content: [{ type: "text", text: `Deleted note ${id}.` }],
        structuredContent: { id, deleted: true },
      };
    },
  );

  return server;
}

const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch: (request, env, ctx) => handler(request, env, ctx),
} satisfies ExportedHandler<Env>;
