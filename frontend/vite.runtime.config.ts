import { defineConfig } from 'vite'

/** Gera public/editor/runtime-react.js, o React que o iframe do editor carrega (ver editor-runtime/). */
export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'public/editor',
    emptyOutDir: true,
    lib: {
      entry: 'editor-runtime/runtimeReact.ts',
      name: 'trilhaRuntimeReact',
      formats: ['iife'],
      fileName: () => 'runtime-react.js',
    },
  },
})
