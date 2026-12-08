import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Fills in the public address and, for builds, a Content Security Policy.
function htmlExtras(env) {
  const site = `${(env.SITE_URL || 'https://babatundeawo.github.io/video-streaming-platform').replace(/\/$/, '')}/`
  const auth = env.VITE_FIREBASE_AUTH_DOMAIN
  const policy = [
    "default-src 'self'",
    "script-src 'self' https://apis.google.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "media-src 'self' blob: https://res.cloudinary.com",
    "font-src 'self'",
    "connect-src 'self' https://*.googleapis.com https://api.cloudinary.com https://res.cloudinary.com",
    `frame-src ${auth ? `https://${auth}` : "'none'"}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'html-extras',
    transformIndexHtml: {
      order: 'post',
      handler: (html, ctx) => ({
        html: html.replaceAll('%SITE_URL%', site),
        tags: ctx.server ? [] : [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
      }),
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n` })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc></url></urlset>\n`,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  return {
    // Relative paths work both at /video-streaming-platform/ and on a custom domain.
    base: './',
    plugins: [
      react(),
      htmlExtras(env),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          id: './',
          name: 'Afterglow',
          short_name: 'Afterglow',
          description: 'Watch, upload and share videos.',
          lang: 'en',
          start_url: './',
          scope: './',
          display: 'standalone',
          theme_color: '#0e0b14',
          background_color: '#0e0b14',
          categories: ['entertainment', 'video'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          shortcuts: [
            { name: 'Upload a video', url: './#/upload' },
            { name: 'Subscriptions', url: './#/subscriptions' },
            { name: 'Library', url: './#/library' },
          ],
          screenshots: [
            { src: 'screenshots/wide.jpg', sizes: '1280x720', type: 'image/jpeg', form_factor: 'wide', label: 'Home feed' },
            { src: 'screenshots/narrow.jpg', sizes: '390x844', type: 'image/jpeg', form_factor: 'narrow', label: 'Watching on a phone' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico}', '**/*latin-wght-normal*.woff2'],
          globIgnores: ['screenshots/**', 'og.png', '404.html'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ url, request }) => url.hostname === 'res.cloudinary.com' && request.destination === 'image',
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'posters', expiration: { maxEntries: 80, maxAgeSeconds: 7 * 24 * 3600 }, cacheableResponse: { statuses: [0, 200] } },
            },
          ],
        },
      }),
    ],
  }
})
