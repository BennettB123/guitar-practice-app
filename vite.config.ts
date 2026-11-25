import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// `npm run dev:phone` uses --mode phone: serve HTTPS on the LAN so mobile browsers
// allow microphone access (getUserMedia requires a secure context).
export default defineConfig(({ mode }) => ({
  plugins: mode === 'phone' ? [basicSsl()] : [],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
}));
