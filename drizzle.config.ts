import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./db/schema.ts", // only table definitions
  out: "./drizzle",
  driver: "expo",
  dialect: "sqlite",
});
