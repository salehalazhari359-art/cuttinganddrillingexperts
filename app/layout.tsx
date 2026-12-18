import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { formatSeoTitle } from '@/lib/seo'
import { siteConfig } from '@/data/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.cuttinganddrillingexperts.com'),

  title: {
    default: formatSeoTitle('قص وتخريم الخرسانة في السعودية'),
    template: '%s',
  },

  description:
    `خبراء القص والتخريم يقدمون خدمات قص وتخريم وفتح كور الخرسانة في ${siteConfig.serviceAreaText} بأحدث المعدات وبدون تكسير. اتصل الآن ${siteConfig.phone}.`,

  authors: [{ name: 'خبراء القص والتخريم' }],
  creator: 'خبراء القص والتخريم',
  publisher: 'خبراء القص والتخريم',
  other: {
    'geo.region': 'SA',
    'geo.placename': 'السعودية',
  },

  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },

  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    siteName: 'خبراء القص والتخريم',

    title:
      `قص وتخريم وفتح كور في ${siteConfig.serviceAreaText} | خبراء القص والتخريم`,

    description:
      `خدمات قص وتخريم وفتح كور الخرسانة في ${siteConfig.serviceAreaText} بأحدث المعدات والتقنيات العالمية مع سرعة تنفيذ ودقة عالية.`,

    images: [
      {
        url: '/images/services/cutting.jpg',
        width: 1200,
        height: 630,
        alt: 'قص وتخريم الخرسانة في السعودية',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',

    title:
      `قص وتخريم الخرسانة في ${siteConfig.serviceAreaText} | خبراء القص والتخريم`,

    description:
      `أفضل خدمات قص وتخريم وفتح كور الخرسانة في ${siteConfig.serviceAreaText}. اتصل الآن ${siteConfig.phone}.`,

    images: ['/images/services/cutting.jpg'],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },

  category: 'construction',
}
export const viewport: Viewport = {
  themeColor: '#8a5b00',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl" className="bg-background" suppressHydrationWarning>
      <head>

        {/* Google Tag Manager */}
        <Script id="gtm-script" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){
              w[l]=w[l]||[];
              w[l].push({
                'gtm.start': new Date().getTime(),
                event:'gtm.js'
              });

              var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),
              dl=l!='dataLayer'?'&l='+l:'';

              j.async=true;
              j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;

              f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-KFBVCF9R');
          `}
        </Script>

        {/* تحسين SEO المحلي */}
        <meta name="language" content="Arabic" />
        <meta name="coverage" content="Saudi Arabia" />
        <meta name="distribution" content="global" />
        <meta name="rating" content="general" />

      </head>
            <body className="font-sans antialiased">

        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KFBVCF9R"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>

        <ThemeProvider>
          {children}
        </ThemeProvider>

        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}