import type { DataSource } from "typeorm";

export async function resetDatabase(dataSource: DataSource) {
  assertTestDatabase(dataSource.options.database);
  const tables = dataSource.entityMetadatas
    .map((entity) => `"${entity.tableName}"`)
    .join(", ");
  await dataSource.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
}

export function assertTestDatabase(
  name: string | Uint8Array | undefined,
): asserts name is string {
  if (typeof name !== "string" || !/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(`Refusing to use "${String(name)}" as the e2e database`);
  }
}
