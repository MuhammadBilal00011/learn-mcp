import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "learn-mcp-step-02",
    compatibilityDate: "2026-12-31",
    entrypoint,
    env: {
      NOTES: bindings.kv({ id: "d6b44343981a4c418facd2c80dc56fd5" }),
    },
  },
});
