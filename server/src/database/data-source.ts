import { join } from "node:path";
import { DataSource } from "typeorm";
import { databaseOptions } from "./database.options.js";

/**
 * Used only by the TypeORM CLI (migrations), which runs on the compiled
 * files in dist/, so the paths below point at .js files.
 * The Nest app does not import this file.
 */
export default new DataSource({
  ...databaseOptions,
  entities: [join(import.meta.dirname, "..", "**", "*.entity.js")],
  migrations: [join(import.meta.dirname, "migrations", "*.js")],
});
