import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// `npm run dev:phone` uses --mode phone: serve HTTPS on the LAN so mobile browsers
// allow microphone access (getUserMedia requires a secure context).
export default defineConfig(({ mode }) => ({
  // Relative asset URLs so the build works from any folder (e.g. /guitar-practice/),
  // not just the site root. Safe because the app uses hash routing.
  base: './',
  plugins: mode === 'phone' ? [basicSsl()] : [],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
}));
