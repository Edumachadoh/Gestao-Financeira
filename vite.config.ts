/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // Tailwind v4: a configuração (cores, fontes) fica no CSS, em src/styles/index.css (@theme).
    tailwindcss(),
    VitePWA({
      // Trade-off: 'autoUpdate' troca para a versão nova assim que ela é baixada.
      // A alternativa 'prompt' mostraria um aviso "Nova versão disponível". Ela é melhor
      // quando há formulário aberto que pode perder dados, mas exige mais uma tela.
      // Com dados mockados, 'autoUpdate' basta. Vale reavaliar quando houver back-end.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'Contas da Casa',
        short_name: 'Contas da Casa',
        description: 'Organize e acompanhe as contas da sua casa.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0F6B5E',
        background_color: '#F4F6F8',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Pré-cache de tudo que o build gera: o app abre mesmo sem internet.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // SPA: qualquer rota (/contas, /analises...) offline cai no index.html.
        navigateFallback: '/index.html',
        // As fontes vêm do Google Fonts (como pedido), que fica fora do build.
        // Sem estas regras, o app offline cairia na fonte do sistema.
        // Alternativa: hospedar as fontes com @fontsource (offline desde a 1ª visita,
        // sem depender do Google), mas fugiria do "via Google Fonts" da especificação.
        runtimeCaching: [
          {
            // O CSS do Google Fonts muda raramente: mostra o do cache e atualiza em segundo plano.
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            // Os arquivos de fonte têm URL versionada e nunca mudam: cache primeiro, por 1 ano.
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
