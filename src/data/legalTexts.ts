export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDocument {
  id: 'privacy' | 'terms';
  title: string;
  lastUpdated: string;
  contactEmail: string;
  intro: string;
  sections: LegalSection[];
}

export const LEGAL_STORAGE_KEY = 'comflu_legal_accepted';

export const PRIVACY_POLICY_DOC: LegalDocument = {
  id: 'privacy',
  title: 'Privacy Policy',
  lastUpdated: 'Last Updated: December 20, 2026',
  contactEmail: 'contact.comflu@gmail.com',
  intro:
    'Comflu ("Comflu", "we", "our", or "us") operates comflu.app, a visual product discovery and price-comparison service ("Find What You See"). This Privacy Policy explains how information is handled when you browse video feeds, scan product images or links, and save items to your bag.',
  sections: [
    {
      heading: '1. Information You Provide & Visual Scan Data',
      body: [
        'When you capture a photo, upload an image, or paste a product/video URL in Comflu, the submitted image or query is processed solely to identify the product and retrieve retailer price comparisons.',
        'Comflu does not require account registration to use core discovery or visual scanning features. Uploaded images are compressed in your browser prior to analysis and are not permanently published or sold to third parties.',
      ],
    },
    {
      heading: '2. Local Browser Storage & Preferences',
      body: [
        'Comflu uses browser localStorage to remember your Privacy Policy & Terms of Use acceptance ("comflu_legal_accepted"), your Saved Bag items, liked clips, and recent visual scan history on your device so your session persists across refreshes.',
        'You may clear your browser storage at any time to remove saved items and local preferences.',
      ],
    },
    {
      heading: '3. Third-Party Stores, Embeds & External Links',
      body: [
        'Comflu redirects you to independent third-party merchants (such as Amazon, Best Buy, Sephora, Nike, Walmart, Target, eBay, Apple Store, and Google Shopping) and may display embedded YouTube video players.',
        'When you click an outbound store link or interact with an embedded video player, those third-party platforms operate under their own privacy policies and cookie practices. Comflu does not control and is not responsible for the data practices of external websites.',
      ],
    },
    {
      heading: '4. Sponsored & Affiliate Disclosures',
      body: [
        'Certain retailer links or product placements may be labeled as Sponsored or Affiliate. Clicking an affiliate link may allow Comflu to earn a referral commission at no additional cost to you.',
      ],
    },
    {
      heading: '5. Security, Children & Policy Updates',
      body: [
        'We apply standard transport encryption (HTTPS) and reasonable safeguards for requests processed through comflu.app. Comflu is intended for a general audience and is not directed to children under 13.',
        'We may update this Privacy Policy from time to time by revising the "Last Updated" date above. For privacy inquiries, contact us at contact.comflu@gmail.com.',
      ],
    },
  ],
};

export const TERMS_OF_USE_DOC: LegalDocument = {
  id: 'terms',
  title: 'Terms of Use',
  lastUpdated: 'Last Updated: December 20, 2026',
  contactEmail: 'contact.comflu@gmail.com',
  intro:
    'Welcome to Comflu (comflu.app). By accessing or using our website, visual product scanner, video discovery feed, or price-comparison tools, you agree to be bound by these Terms of Use.',
  sections: [
    {
      heading: '1. Informational Price-Comparison Service Only',
      body: [
        'Prices and stock information are for informational purposes only. Comflu does not sell products directly and redirects users to third-party stores.',
        'Comflu is not a merchant of record, does not process payments, does not hold inventory, and does not fulfill, ship, or accept returns for any third-party product.',
      ],
    },
    {
      heading: '2. Accuracy of Matches, Prices & Stock',
      body: [
        'Visual product recognition, retailer prices, shipping estimates, seller trust indicators, and stock statuses ("In Stock", "Low Stock", "Out of Stock") are automated estimates sourced at the time of analysis and can change rapidly on external merchant websites.',
        'Always verify the final price, availability, shipping fees, taxes, and warranty terms directly on the destination retailer page before completing a purchase.',
      ],
    },
    {
      heading: '3. Third-Party Links, Embeds & Disclosures',
      body: [
        'Comflu includes embedded third-party video previews (such as YouTube Shorts) and outbound merchant links. Some results may include clearly labeled Sponsored or Affiliate placements.',
        'All third-party trademarks, brand names, and product titles belong to their respective owners and are used solely for product identification and comparison.',
      ],
    },
    {
      heading: '4. Acceptable Use',
      body: [
        'You agree to use Comflu only for lawful personal shopping and research purposes, and not to automate bulk scraping, interfere with service availability, or upload unlawful or infringing content.',
      ],
    },
    {
      heading: '5. Disclaimer of Warranties & Limitation of Liability',
      body: [
        'Comflu is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind. To the fullest extent permitted by law, Comflu shall not be liable for any indirect, incidental, or consequential damages arising from your reliance on displayed pricing, stock information, or transactions completed on third-party stores.',
        'Questions about these Terms of Use may be sent to contact.comflu@gmail.com.',
      ],
    },
  ],
};
