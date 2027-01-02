# Bad and good tool design

A deliberately bad version of `create_note` (for comparison only, never deployed):

```ts
server.registerTool("do_it", { inputSchema: z.object({ data: z.any() }) }, handler);
```

| | Bad `do_it` | Good `create_note` |
| --- | --- | --- |
| Name | Says nothing | Uses the user's words: create, note |
| Description | None | Says what it does and when to use it |
| Input | Anything | `title` and `body`, with length limits |
| Wrong input | Reaches the code | Rejected with a clear error |

The model chooses a tool from its name, description and input schema, so the good version is more likely to be picked and called correctly.
