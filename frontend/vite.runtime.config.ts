import { defineConfig } from 'vite'

/** Gera public/editor/runtime-react.js, o React que o iframe do editor carrega (ver editor-runtime/). */
export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'public/editor',
    emptyOutDir: true,
    minify: true,
    rollupOptions: {
      // O "use client" do React Router só importa para servidor; aqui tudo roda no navegador.
      onwarn(aviso, avisar) {
        if (aviso.code !== 'MODULE_LEVEL_DIRECTIVE') avisar(aviso)
      },
    },
    lib: {
      entry: 'editor-runtime/runtimeReact.ts',
      name: 'trilhaRuntimeReact',
      formats: ['iife'],
      fileName: () => 'runtime-react.js',
    },
  },
})
