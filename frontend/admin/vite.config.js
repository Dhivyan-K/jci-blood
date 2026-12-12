import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const base = (env.VITE_API_BASE_URL || '/api').trim();
  const target = (env.VITE_DEV_PROXY_TARGET || 'http://localhost:5000').trim();
  return {
    plugins: [react()],
    server: {
      port: 5175,
      strictPort: true,
      proxy: base.startsWith('/') ? { [base]: { target, changeOrigin: true, secure: false } } : undefined,
    },
  };
});
