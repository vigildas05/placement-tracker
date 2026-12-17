import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Keep describe/it/expect/beforeAll… as globals so the test files need no imports.
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/setup.js'],
    testTimeout: 30000,
    hookTimeout: 60000,
    // Each test file runs in its own child process (no vm sandbox), one file at a time.
    pool: 'forks',
    fileParallelism: false,
  },
});
