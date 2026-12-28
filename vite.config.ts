import { defineConfig } from 'vitest/config';

// The built page may only load its own files and talk to the job search.
const RULES = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self' data:; img-src 'self' data:; connect-src https://jobsearch.api.jobtechdev.se; base-uri 'none'; form-action 'self'";

export default defineConfig({
  // Relative paths, so the page works on GitHub Pages whatever the repository is called.
  base: './',
  plugins: [{
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: RULES }, injectTo: 'head-prepend' }],
  }],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
