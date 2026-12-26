/// <reference types="vitest/config" />
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import hosting from './vercel.json'

// The preview server (used by the browser tests) sends the production headers, plus the local database address.
const headers = Object.fromEntries(hosting.headers[0].headers.map(({ key, value }) =>
  [key, value.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:54321 ws://127.0.0.1:54321")]))

// /version.txt names the commit that is live. `git archive` stamps public/version.txt (see .gitattributes); a build made in
// a checkout, which a deploy from a working copy is, stamps it here. With neither, the placeholder stays.
const versionStamp = (): Plugin => {
  let out = 'dist'
  return {
    name: 'version-stamp', apply: 'build',
    configResolved: (config) => { out = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const file = resolve(out, 'version.txt')
      try { if (readFileSync(file, 'utf8').startsWith('$Format')) writeFileSync(file, execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString()) } catch { /* no git here */ }
    },
  }
}

// the commit this build came from, for error reports: stamped by `git archive`, asked of git in a checkout
const version = (() => {
  const stamped = readFileSync(resolve(__dirname, 'public/version.txt'), 'utf8').trim()
  if (!stamped.startsWith('$Format')) return stamped
  try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' }
})()

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    versionStamp(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['icons/*.png', 'media/poster.webp'],
      manifest: {
        name: 'Kadaisi Parcel', short_name: 'Kadaisi', description: 'Same-day parcel delivery across Chennai.',
        id: '/', lang: 'en-IN', categories: ['business', 'productivity'], start_url: '/', display: 'standalone', background_color: '#000000', theme_color: '#000000',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Track a parcel', url: '/track', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Live map', url: '/app/map', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Send a parcel', url: '/signup', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      // The film is streamed, never precached.
      // the 3D library is large and only the 3D world and the desktop road need it (`scene-*` and `models-*` are the parts
      // they share), so it is not downloaded ahead of time
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg}'], globIgnores: ['real/**', '**/World-*.js', '**/HomeRoad-*.js', '**/scene-*.js', '**/models-*.js', '**/road.worker-*.js'], navigateFallback: '/index.html' },
    }),
  ],
  server: { port: 5173, strictPort: true },
  preview: { headers },
  test: { environment: 'node', include: ['tests/{unit,security,component}/**/*.test.{ts,tsx}'], fileParallelism: false, testTimeout: 20000 },
})
