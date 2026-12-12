import { join } from "node:path";
import { DataSource } from "typeorm";
import { databaseOptions } from "./database.options.js";

// Only for the TypeORM CLI, which runs on the compiled files in dist/
export default new DataSource({
  ...databaseOptions,
  entities: [join(import.meta.dirname, "..", "**", "*.entity.js")],
  migrations: [join(import.meta.dirname, "migrations", "*.js")],
});
