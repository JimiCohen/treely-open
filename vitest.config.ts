import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { TREELY_FREE_CODE: 'TESTCODE' },
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20000,
  },
});
