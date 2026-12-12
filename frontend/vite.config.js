import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Relative /api requests use the local backend unless an explicit proxy target is set.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const base = (env.VITE_API_BASE_URL || '/api').trim();
  const target = (env.VITE_DEV_PROXY_TARGET || (base.startsWith('/') ? 'http://localhost:5000' : '')).trim();
  const proxy =
    target && base.startsWith('/')
      ? { [base]: { target, changeOrigin: true, secure: false } }
      : undefined;

  return {
    plugins: [react()],
    server: { port: 5173, proxy },
  };
});
