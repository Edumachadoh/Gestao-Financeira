import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Gera os PNGs do PWA (Android, iOS e favicon) a partir de um único SVG.
// Rode `npm run icons` só quando trocar public/icon.svg. Os PNGs ficam versionados
// em public/, assim o build não depende do gerador.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // O ícone maskable precisa de margem (o Android recorta em círculo/squircle)
    // e de fundo na cor da marca, não transparente.
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0F6B5E' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0F6B5E' } },
  },
  images: ['public/icon.svg'],
})
