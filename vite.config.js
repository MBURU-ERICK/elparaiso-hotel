import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import { stagingApiOrigin } from './src/config/api.js'
import { validateProductionApiOrigin } from './scripts/release-config.mjs'
import { canonicalPaths, propertySectionPaths, routeAliases } from './src/config/site.js'

const prerenderedPaths = new Set([...canonicalPaths, ...propertySectionPaths, ...Object.keys(routeAliases), '/booking'])

const prerenderedPreview = {
  name: 'prerendered-preview',
  configurePreviewServer(server) {
    server.middlewares.use((request, _response, next) => {
      const { pathname, search } = new URL(request.url, 'http://localhost')
      if (pathname !== '/' && prerenderedPaths.has(pathname)) request.url = `${pathname}/${search}`
      next()
    })
  },
}


export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    validateProductionApiOrigin(process.env.VITE_API_URL || (mode === 'staging' ? stagingApiOrigin : env.VITE_API_URL))
  }
  return {
    plugins: [react(), prerenderedPreview], build: { manifest: true },
    ...(mode === 'staging' && { define: { 'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || stagingApiOrigin) } }),
  }
})
