import {cloudflare} from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const stripRedirectsPlugin = {
  name: 'strip-cf-redirects',
  closeBundle() {
    const builtRedirects = path.resolve(
      __dirname,
      '.cloudflare/output/v1/workers/default/assets/_redirects'
    );
    if (fs.existsSync(builtRedirects)) {
      fs.unlinkSync(builtRedirects);
    }
  },
};

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), cloudflare(), stripRedirectsPlugin],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
