import { chromium } from '@playwright/test'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="#0B1020"/><rect x="116" y="136" width="280" height="240" rx="28" fill="#B9773F"/><rect x="234" y="136" width="44" height="240" fill="#F4C15A"/><path d="M256 196l60 60-60 60-60-60z" fill="#FFD46B"/></svg>`
const b = await chromium.launch(); const p = await b.newPage()
for (const s of [192, 512]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<style>body{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${svg}`); await p.screenshot({ path: `public/icons/icon-${s}.png` }) }
await b.close()
