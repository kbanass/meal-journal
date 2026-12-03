import type { DataSourceOptions } from "typeorm";

/**
 * Connection settings shared by the Nest app and the TypeORM CLI.
 * The values come from the root .env, the same one Docker Compose uses.
 */
export const databaseOptions = {
  type: "postgres",
  host: process.env.POSTGRES_HOST ?? "localhost",
  port: Number(process.env.POSTGRES_PORT ?? 5432),
  username: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  // The schema changes only through migrations, never automatically
  synchronize: false,
} satisfies DataSourceOptions;
