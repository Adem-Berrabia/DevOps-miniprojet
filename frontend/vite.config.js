import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev (npm run dev) the API is proxied to a locally running backend.
// In Docker, nginx does the proxying (see nginx.conf).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
