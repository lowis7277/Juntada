/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

// Versión de esta compilación: el momento en que se compiló (para saber cuál es más nueva)
// y el commit, si se compila en GitHub Actions.
const BUILD = {
  at: Date.now(),
  id: (process.env.GITHUB_SHA ?? 'local').slice(0, 7),
};

// La app se publica en https://lowis7277.github.io/Juntada/, por eso la base.
export default defineConfig({
  base: '/Juntada/',
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [react()],
  server: { port: 8765 },
  preview: { port: 8765 },
  test: { environment: 'node' },
});
