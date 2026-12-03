import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// e2e tests start the whole app, which needs the database settings.
// Locally they come from the .env files, in CI from the job's environment.
for (const file of ['.env', '../.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
