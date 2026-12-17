import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

for (const file of ['.env', '../.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

if (!process.env.POSTGRES_DB) {
  throw new Error('POSTGRES_DB is not set: copy .env.example to .env');
}
process.env.POSTGRES_DB = `${process.env.POSTGRES_DB}_test`;

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['test/setup/global-setup.ts'],
    fileParallelism: false,
  },
});
