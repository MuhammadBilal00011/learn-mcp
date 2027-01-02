import { exports } from "cloudflare:workers";
import { expect, it } from "vitest";

async function call(name: string, args: object): Promise<any> {
  const res = await exports.default.fetch("http://localhost/mcp", {
    method: "POST",
    headers: { host: "localhost", "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  });
  const text = await res.text();
  return JSON.parse(text.slice(text.indexOf("{"))).result;
}

it("creates, lists, reads and deletes a note", async () => {
  const { id } = (await call("create_note", { title: "Test", body: "Hello" })).structuredContent;
  expect((await call("list_notes", {})).structuredContent.notes).toContainEqual({ id, title: "Test" });
  expect((await call("get_note", { id })).structuredContent.body).toBe("Hello");
  expect((await call("delete_note", { id })).structuredContent.deleted).toBe(true);
  expect((await call("get_note", { id })).isError).toBe(true);
});

it("rejects an empty title", async () => {
  expect((await call("create_note", { title: " ", body: "x" })).isError).toBe(true);
});
