import React from 'react';
import type { Metadata } from 'next';
import { Providers } from '@/src/components/Providers';

export const metadata: Metadata = {
  metadataBase: new URL('https://comflu.ai.studio'),
  title: {
    default: 'Comflu – AI-Powered Video Shopping & Price Intelligence',
    template: '%s | Comflu',
  },
  description:
    'Comflu transforms video content into interactive shopping experiences with AI product recognition, price intelligence, and real-time retailer comparisons.',
  keywords: [
    'AI Video Shopping',
    'AI Product Recognition',
    'Price Intelligence',
    'Real-Time Price Comparison',
    'Retailer Intelligence',
    'Video Commerce',
    'Comflu',
    'E-Commerce AI',
    'Video Shopping Discovery',
  ],
  authors: [{ name: 'Comflu Team', url: 'https://comflu.ai.studio' }],
  creator: 'Comflu Inc.',
  publisher: 'Comflu Inc.',
  applicationName: 'Comflu',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://comflu.ai.studio',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://comflu.ai.studio',
    siteName: 'Comflu',
    title: 'Comflu – AI-Powered Video Shopping & Price Intelligence',
    description:
      'Comflu transforms video content into interactive shopping experiences with AI product recognition, price intelligence, and real-time retailer comparisons.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80',
        width: 1200,
        height: 630,
        alt: 'Comflu – AI-Powered Video Shopping & Price Intelligence',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Comflu – AI-Powered Video Shopping & Price Intelligence',
    description:
      'Comflu transforms video content into interactive shopping experiences with AI product recognition, price intelligence, and real-time retailer comparisons.',
    images: [
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80',
    ],
    creator: '@comflu',
  },
  verification: {
    google: 'GOOGLE_VERIFICATION_KODU',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="canonical" href="https://comflu.ai.studio" />
        <meta name="theme-color" content="#09090b" />
      </head>
      <body className="bg-black text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
