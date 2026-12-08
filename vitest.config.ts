import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${dir('./src')}/` },
      { find: '@mocks', replacement: dir('./test/__mocks__') }
    ]
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['test/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['**/*.d.ts', 'src/main.ts', 'src/shared/types/**'],
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: 'coverage',
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 }
    }
  }
})
