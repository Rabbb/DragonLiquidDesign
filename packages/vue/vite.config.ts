import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
  ],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        mdx: resolve(import.meta.dirname, 'src/mdx.ts'),
      },
      formats: ['es'],
      fileName: (_format, entry) => entry + '.js',
      cssFileName: 'dragon-liquid',
    },
    rollupOptions: {
      external: ['vue', 'reka-ui', '@dragon-liquid/dlmdx'],
      output: {
        globals: {
          vue: 'Vue',
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
