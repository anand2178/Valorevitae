import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({command}) => {
  return {
    ...(command === 'build'
      ? {
          define: {
            'process.env.NODE_ENV': JSON.stringify('production'),
          },
        }
      : {}),
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'script-defer',
        includeAssets: [],
        manifest: {
          id: '/',
          name: 'VALOREVITAE Luxury Storefront',
          short_name: 'VALOREVITAE',
          description: 'Elevate your presence. Define your value. Luxury outfits, Signature Collection, and Privilege Club.',
          theme_color: '#111111',
          background_color: '#F6F2EA',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // Precache only the lightweight app shell so first visit never stalls
          // downloading Firebase SDKs or lazy routes in the background.
          globPatterns: [
            'index.html',
            'manifest.webmanifest',
            'registerSW.js',
            'icon.svg',
            'apple-touch-icon.png',
            'pwa-192x192.png',
            'pwa-512x512.png',
          ],
          navigateFallback: null,
          navigateFallbackDenylist: [/^\/__/, /^\/api/],
          runtimeCaching: [
            {
              urlPattern: ({request}) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'valorevitae-pages-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/assets\/.*\.js$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'valorevitae-js-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/(?:assets|src\/assets)\/.*\.(?:jpg|jpeg|png|webp|svg)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'valorevitae-media-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Inlines the single small compiled stylesheet (~9 KB gzipped) into index.html
      // during production builds so no render-blocking CSS request delays LCP.
      {
        name: 'inline-compiled-css',
        apply: 'build',
        enforce: 'post',
        transformIndexHtml(html, ctx) {
          if (!ctx.bundle) return html;
          let updated = html;
          for (const [fileName, chunk] of Object.entries(ctx.bundle)) {
            if (chunk.type === 'asset' && fileName.endsWith('.css')) {
              const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const linkRe = new RegExp(
                `<link\\b[^>]*rel=["']stylesheet["'][^>]*href=["']\\/${escaped}["'][^>]*>\\s*`,
                'i'
              );
              if (linkRe.test(updated)) {
                const css =
                  typeof chunk.source === 'string'
                    ? chunk.source
                    : Buffer.from(chunk.source).toString('utf8');
                updated = updated.replace(linkRe, () => `<style>${css}</style>\n    `);
                delete ctx.bundle[fileName];
              }
            }
          }
          return updated;
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-firebase-app-auth',
                test: /[\\/]node_modules[\\/](?:@firebase[\\/](?:app|auth|util|component|logger)|firebase[\\/](?:app|auth))[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-firebase-firestore',
                test: /[\\/]node_modules[\\/](?:@firebase[\\/]firestore(?:-lite)?|firebase[\\/]firestore(?:[\\/]lite)?|@grpc)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-icons',
                test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
                priority: 15,
              },
            ],
          },
        },
      },
    },
    // Pre-bundle all client runtime and lazy-route deps at boot and disable
    // runtime discovery so lazy routes with HMR disabled cannot re-hash deps
    // or split React across mismatched .vite/deps instances.
    optimizeDeps: {
      noDiscovery: true,
      holdUntilCrawlEnd: false,
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'qrcode.react',
        'firebase/app',
        'firebase/app-check',
        'firebase/auth',
        'firebase/firestore/lite',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
