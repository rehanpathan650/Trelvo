import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_DEV_API_TARGET || 'http://localhost:5000';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // Proxying keeps the app and the API on one origin in dev, so the
      // session cookie can stay SameSite=Strict.
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
      },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          // Vite 8 (rolldown) only accepts the function form.
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            const pkg = id.replace(/\\/g, '/').split('node_modules/').pop();
            if (/^(react|react-dom|react-router|react-router-dom|scheduler)\//.test(pkg)) return 'react';
            if (/^(framer-motion|motion-dom|motion-utils|gsap|@gsap)\//.test(pkg)) return 'motion';
            if (/^(react-hook-form|@hookform|zod)\//.test(pkg)) return 'forms';
            return undefined;
          },
        },
      },
    },
  };
});
