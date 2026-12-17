import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { DataSource } from "typeorm";
import { databaseOptions } from "../../src/database/database.options.js";
import { assertTestDatabase } from "./reset-database.js";

const migrationsDir = join(
  import.meta.dirname,
  "..",
  "..",
  "src",
  "database",
  "migrations",
);

export async function setup() {
  const name = databaseOptions.database;
  assertTestDatabase(name);
  await createDatabaseIfMissing(name);

  const dataSource = new DataSource({
    ...databaseOptions,
    migrations: await loadMigrations(),
  });
  await dataSource.initialize();
  await dataSource.runMigrations({ transaction: "all" });
  await dataSource.destroy();
}

async function createDatabaseIfMissing(name: string) {
  const client = new pg.Client({
    host: databaseOptions.host,
    port: databaseOptions.port,
    user: databaseOptions.username,
    password: databaseOptions.password,
    database: "postgres",
  });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name],
    );
    // Not a query parameter: Postgres does not allow one for a database name
    if (rowCount === 0) await client.query(`CREATE DATABASE "${name}"`);
  } finally {
    await client.end();
  }
}

async function loadMigrations() {
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".ts"));
  const modules = await Promise.all(
    files.map((f) => import(pathToFileURL(join(migrationsDir, f)).href)),
  );
  return modules.flatMap((m: Record<string, unknown>) =>
    Object.values(m).filter((v) => typeof v === "function"),
  ) as (new () => never)[];
}
