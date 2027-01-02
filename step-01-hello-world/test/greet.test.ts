import { exports } from "cloudflare:workers";
import { expect, it } from "vitest";

async function greet(name: string, id: number): Promise<string> {
  const res = await exports.default.fetch("http://localhost/mcp", {
    method: "POST",
    headers: { host: "localhost", "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name: "greet", arguments: { name } } }),
  });
  return res.text();
}

it("keeps 20 concurrent greetings separate", async () => {
  const names = Array.from({ length: 20 }, (_, i) => `user-${i}-end`);
  const replies = await Promise.all(names.map(greet));
  replies.forEach((reply, i) => {
    expect(reply).toContain(`Hello, ${names[i]}!`);
  });
});
