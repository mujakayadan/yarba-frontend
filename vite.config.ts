import path from 'node:path';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import { defineConfig } from 'vitest/config';

const vendorChunk = (id: string): string | undefined => {
  if (!id.includes('node_modules')) {
    return undefined;
  }

  if (id.includes('react-pdf') || id.includes('pdfjs-dist')) {
    return 'pdf';
  }
  if (id.includes('@mui') || id.includes('@emotion')) {
    return 'mui';
  }
  if (id.includes('@tanstack/react-query')) {
    return 'query';
  }
  if (
    id.includes('react-dom') ||
    id.includes('react-router') ||
    id.includes('/react/') ||
    id.includes('\\react\\')
  ) {
    return 'react-vendor';
  }
  if (id.includes('axios') || id.includes('react-markdown')) {
    return 'utils';
  }

  return undefined;
};

export default defineConfig(async ({ mode }) => {
  if (mode !== 'test') {
    await build({
      configFile: false,
      publicDir: false,
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      build: {
        outDir: 'public/chicken-ninja',
        lib: {
          entry: 'games/chicken-ninja/main.tsx',
          formats: ['iife'],
          name: 'ChickenNinja',
          fileName: () => 'game.js',
          cssFileName: 'game',
        },
      },
    });
  }
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 3000,
      open: false,
    },
    build: {
      outDir: 'build',
      sourcemap: false,
      rolldownOptions: {
        output: {
          manualChunks: vendorChunk,
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.ts',
      testTimeout: 15000,
      maxWorkers: 2,
    },
  };
});
