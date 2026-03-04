import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    nodePolyfills({
      protocolImports: true,
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
      include: ['events', 'util', 'stream', 'buffer', 'process'],
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@convex': path.resolve(__dirname, '../convex/_generated'),
      // Force all convex/react and @convex-dev/auth imports to use the
      // client-local copies so there is never more than one instance.
      'convex/react': path.resolve(__dirname, './node_modules/convex/react'),
      'convex/browser': path.resolve(__dirname, './node_modules/convex/browser'),
      'convex/server': path.resolve(__dirname, './node_modules/convex/server'),
      'convex/values': path.resolve(__dirname, './node_modules/convex/values'),
      '@convex-dev/auth': path.resolve(__dirname, './node_modules/@convex-dev/auth'),
    },
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'convex', '@convex-dev/auth'],
  },
  define: {
    global: 'globalThis',
    'process.env': {},
  },
  optimizeDeps: {
    include: ['convex/react', '@convex-dev/auth/react'],
    esbuildOptions: {
      define: {
        global: 'globalThis',
      },
    },
  },
  build: {
    outDir: '../dist/public',
    emptyOutDir: true,
    commonjsOptions: {
      include: [/node_modules/],
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
});
