import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { userscriptBannerPlugin } from './scripts/vite-plugin-userscript';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as {
  version: string;
};

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    target: 'es2022',
    lib: {
      entry: resolve(__dirname, 'src/main.ts'),
      name: 'ReWebSearchLayout',
      formats: ['iife'],
      fileName: () => 'reweb-search-layout.user.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
  plugins: [
    userscriptBannerPlugin({
      fileName: 'reweb-search-layout.user.js',
      metaFileName: 'reweb-search-layout.meta.js',
    }),
  ],
});
