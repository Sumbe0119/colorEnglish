import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ColorEnglish — Англи хэл сур',
    short_name: 'ColorEnglish',
    lang: 'mn',
    start_url: '/',
    display: 'standalone',
    background_color: '#101827',
    theme_color: '#101827',
    icons: [{src: '/logo/mobile-logo.png', type: 'image/png'}],
  };
}
