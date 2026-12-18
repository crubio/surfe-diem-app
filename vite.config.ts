import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'
import ViteImageOptimize from 'vite-plugin-imagemin'
import svgr from 'vite-plugin-svgr'

/**
 * Dev-only API proxy. With DEV_API_PROXY set (e.g. https://api.surfe-diem.com), `vite dev`
 * forwards /api and /tide-explorer-api to that host and the app calls them same-origin, so the
 * production API's CORS allow-list (which excludes localhost for /ask) doesn't apply.
 * The browser's Origin header is dropped so the target treats calls as non-CORS requests.
 * Ignored by `vite build`.
 */
const devProxy = (target: string): Record<string, ProxyOptions> => {
  const options: ProxyOptions = {
    target,
    changeOrigin: true,
    secure: true,
    configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
  }
  return { '/api': options, '/tide-explorer-api': options }
}

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const proxyTarget = command === 'serve' ? loadEnv(mode, process.cwd(), '').DEV_API_PROXY : undefined

  return {
    // API_URL (src/config) becomes '' so every request is relative and goes through the proxy.
    define: proxyTarget ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('') } : {},
    server: proxyTarget ? { proxy: devProxy(proxyTarget) } : {},
    plugins: [
      react(),
      svgr(),
      ViteImageOptimize({
        gifsicle: {
          optimizationLevel: 7,
          interlaced: false
        },
        optipng: {
          optimizationLevel: 7
        },
        mozjpeg: {
          quality: 60,
          progressive: true,
          smooth: 1
        },
        webp: {
          quality: 75,
          method: 6
        },
        pngquant: {
          quality: [0.8, 0.9],
          speed: 4
        },
        svgo: {
          plugins: [
            {
              name: 'removeViewBox'
            },
            {
              name: 'removeEmptyAttrs',
              active: false
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        src: "/src",
        features: "/src/features",
        config: "/src/config",
        lib: "/src/lib",
        routes: "/src/routes",
        pages: "/src/pages",
        components: "/src/components",
        utils: "/src/utils",
        providers: "/src/providers",
        assets: "/src/assets",
        "test-utils": "/src/test/test-utils",
        "@features": "/src/features",
        "hooks": "/src/hooks",
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor': ['react', 'react-dom'],
            'mui': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
            'maps': ['mapbox-gl'],
            'utils': ['lodash', 'dayjs', 'axios'],
            'router': ['react-router-dom'],
            'query': ['@tanstack/react-query'],
          }
        }
      }
    }
  }
})

