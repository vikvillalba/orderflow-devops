/// <reference types="vitest/config" />
import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo (y en `vite preview`, que hereda esta config), Vite reenvía /api y /actuator a orders-api: el navegador
// ve un solo origen y no hay CORS que configurar.
const apiTarget = process.env.ORDERFLOW_API ?? 'http://localhost:8080';

// Para el navegador, /api es del mismo origen; se quita Origin para que orders-api
// no lo trate como petición CORS (así funciona en cualquier puerto: dev y preview).
const toApi: ProxyOptions = {
  target: apiTarget,
  configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': toApi,
      '/actuator': toApi,
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.ts',
  },
});
