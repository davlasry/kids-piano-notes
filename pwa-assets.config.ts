import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#F4EEDC' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#F4EEDC' } },
  },
  images: ['public/favicon.svg'],
})
