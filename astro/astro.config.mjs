import { defineConfig } from 'astro/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  site: 'https://www.wombat-gov.dev',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'de', 'fr', 'nl', 'es', 'it', 'pl', 'pt'],
    routing: { prefixDefaultLocale: false, redirectToDefaultLocale: false },
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          assetFileNames: (info) => {
            const name = info.names?.[0] ?? '';
            return name.endsWith('.css')
              ? '_astro/site-[hash][extname]'
              : '_astro/[name]-[hash][extname]';
          },
        },
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          loadPaths: [path.join(here, 'src', 'styles', '_sass')],
          quietDeps: true,
        },
      },
    },
  },
});
