/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La app se publica en https://lowis7277.github.io/Juntada/, por eso la base.
export default defineConfig({
  base: '/Juntada/',
  plugins: [react()],
  server: { port: 8765 },
  preview: { port: 8765 },
  test: { environment: 'node' },
});
