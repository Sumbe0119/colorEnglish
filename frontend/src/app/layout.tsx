import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import { AuthProvider } from '@/components/providers/auth-provider';
import { GuestGate } from '@/components/providers/guest-gate';
import { MotionProvider } from '@/components/providers/motion-provider';
import { SeasonalThemeProvider } from '@/components/providers/seasonal-theme-provider';
import { THEME_INIT_SCRIPT, ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import './interior.css';

// Бичвэр (Andika) ба гарчиг (Nunito) нь globals.css-ийн @font-face-аар self-host хийгдсэн.
const jetbrainsMono = JetBrains_Mono({
  // Монгол Ө/Ү нь cyrillic-ext-д байдаг
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content',
};

export const metadata: Metadata = {
  title: 'ColorEnglish — Монгол хэлнээс Англи хэл сур',
  description:
    'Үг бүрийг өнгөөр ялгаж, өгүүлбэрийг бүхлээр нь ойлгоход тань туслах AI дэмжлэгтэй сургалт. A1-ээс B2 хүртэл.',
  icons: {
    icon: '/logo/favicon.png',
    apple: '/logo/mobile-logo.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme-ийг init script hydration-аас өмнө тавьдаг тул зөрүүг зөвшөөрнө
    <html lang="mn" className={jetbrainsMono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <SeasonalThemeProvider>
            <MotionProvider>
              <AuthProvider>
                <GuestGate>{children}</GuestGate>
              </AuthProvider>
            </MotionProvider>
          </SeasonalThemeProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
