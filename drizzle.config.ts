import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./DB/schema.ts", // only table definitions
  out: "./drizzle",
  driver: "expo",
  dialect: "sqlite",
});
