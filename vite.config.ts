import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: 'dist/bundle-stats.html',
      gzipSize: true,
      brotliSize: true,
      template: 'treemap',
    }),
  ],
  resolve: {
    alias: {
      '@app': path.resolve(__dirname, 'src/app'),
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@features': path.resolve(__dirname, 'src/features'),
      'react-dom/client': 'react-dom/profiling',
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Split react-window cleanly while letting React.lazy isolate Recharts & lazy routes
        manualChunks(id) {
          if (id.includes('node_modules/react-window')) {
            return 'virtualization-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
