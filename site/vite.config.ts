import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ai-github-code-reviewer/',
  plugins: [react()],
  worker: { format: 'es' },
});
