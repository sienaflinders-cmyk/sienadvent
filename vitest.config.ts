import { defineConfig } from 'vitest/config';

// Tests run in plain Node (no Cloudflare plugin needed for logic tests).
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], environment: 'node' } });
