import { seoConfig } from './config.js';

const authorSchema = () => ({
  '@type': 'Person',
  name: seoConfig.author.name,
  url: seoConfig.author.url,
  sameAs: [seoConfig.author.url, seoConfig.author.x]
});

const publisherSchema = () => ({
  '@type': 'Organization',
  name: seoConfig.publisher.name,
  url: seoConfig.publisher.url,
  logo: {
    '@type': 'ImageObject',
    url: seoConfig.publisher.logo
  }
});

export const buildStructuredData = ({ name, url, description, pageType }) => {
  if (pageType === 'notfound') return [];

  if (pageType === 'home') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: seoConfig.siteName,
        alternateName: seoConfig.fullSiteName,
        url,
        description,
        inLanguage: seoConfig.locale,
        author: authorSchema(),
        publisher: publisherSchema()
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: seoConfig.author.name,
        url: seoConfig.author.url,
        sameAs: [seoConfig.author.url, seoConfig.author.x]
      }
    ];
  }

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name,
      url,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript. Requires HTML5.',
      description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD'
      },
      author: authorSchema(),
      provider: publisherSchema(),
      isPartOf: {
        '@type': 'WebSite',
        name: seoConfig.siteName,
        url: seoConfig.publisher.url
      }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: seoConfig.siteName,
          item: seoConfig.publisher.url
        },
        {
          '@type': 'ListItem',
          position: 2,
          name,
          item: url
        }
      ]
    }
  ];
};

export const renderStructuredData = (items) => items
  .map((item) => `<script type="application/ld+json">${JSON.stringify(item)}</script>`)
  .join('');
