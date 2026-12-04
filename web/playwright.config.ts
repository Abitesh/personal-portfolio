import { defineConfig, devices } from '@playwright/test';
const preview = process.env.DAY3_CINEMATIC_URL;
export default defineConfig({
  testDir: './tests', testMatch: '**/*.spec.ts',
  // The private preview loads a large asset pack and owns a full WebGL scene.
  // Keep independent browser contexts from competing for the same GPU/CPU.
  workers: preview ? 1 : undefined,
  use: { baseURL: preview || 'http://127.0.0.1:3100', reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }, { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } }],
  webServer: preview ? undefined : { command: 'npm run dev -- --hostname 127.0.0.1 --port 3100', url: 'http://127.0.0.1:3100', reuseExistingServer: !process.env.CI, timeout: 120000 },
});
