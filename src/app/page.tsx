import React from 'react';
import App from '@/src/App';

export default function HomePage() {
  // Schema.org (JSON-LD) Organization & WebSite structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://comflu.ai.studio/#organization',
        name: 'Comflu',
        url: 'https://comflu.ai.studio',
        logo: {
          '@type': 'ImageObject',
          url: 'https://comflu.ai.studio/logo.png',
          caption: 'Comflu AI Video Shopping',
        },
        sameAs: [
          'https://twitter.com/comflu',
          'https://linkedin.com/company/comflu',
          'https://instagram.com/comflu',
        ],
        description:
          'Next-generation AI video commerce and price intelligence platform.',
      },
      {
        '@type': 'WebSite',
        '@id': 'https://comflu.ai.studio/#website',
        url: 'https://comflu.ai.studio',
        name: 'Comflu',
        description: 'AI-Powered Video Shopping & Price Intelligence',
        publisher: {
          '@id': 'https://comflu.ai.studio/#organization',
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://comflu.ai.studio/feed?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'SoftwareApplication',
        name: 'Comflu AI Vision Commerce',
        operatingSystem: 'All',
        applicationCategory: 'ShoppingApplication',
        offers: {
          '@type': 'Offer',
          price: '0.00',
          priceCurrency: 'USD',
        },
      },
    ],
  };

  return (
    <>
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Semantic Crawlable SEO Structure for Search Bots */}
      <header className="sr-only">
        <h1>AI-Powered Video Shopping &amp; Price Intelligence</h1>
        <p>
          Comflu transforms video content into interactive shopping experiences
          with real-time Gemini Vision product scanning, verified lowest price
          lookups, and cross-retailer intelligence.
        </p>
      </header>

      <main>
        {/* Client Interactive Application */}
        <App />

        {/* Server-Rendered Semantic SEO Content Block (Accessible to Search Bots) */}
        <section className="sr-only" aria-label="Comflu Platform Capabilities">
          <article>
            <h2>AI Product Recognition</h2>
            <p>
              Leveraging advanced multimodal AI and Gemini Vision models,
              Comflu scans frame-by-frame video reels in real time to instantly
              identify products, fashion apparel, tech hardware, and home
              appliances with exact SKU and brand detection.
            </p>
          </article>

          <article>
            <h2>Video Shopping &amp; Discovery</h2>
            <p>
              Discover authentic product reviews, unboxings, and hands-on
              demonstrations in an ultra-smooth vertical video feed. Seamlessly
              tap to inspect 3D product cards, dimensions, specs, and direct
              marketplace purchasing links without leaving the video stream.
            </p>
          </article>

          <article>
            <h2>Real-Time Price Comparison</h2>
            <p>
              Comflu's intelligence engine queries major online marketplaces
              including Amazon, Trendyol, Hepsiburada, and official brand stores
              to surface verified lowest prices, historical price trends, and
              instant drop alerts.
            </p>
          </article>

          <article>
            <h2>Retailer Intelligence</h2>
            <p>
              Gain complete transparency into seller ratings, shipping speeds,
              return policies, and seller trust scores to ensure every purchase
              is safe, authentic, and cost-effective.
            </p>
          </article>
        </section>
      </main>
    </>
  );
}
