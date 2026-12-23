export const seoConfig = {
  siteName: 'Online Tools',
  fullSiteName: 'Online Tools — Free Web Utilities',
  siteUrl: 'https://ot.itisuniqueofficial.com',
  defaultTitle: 'Online Tools — Free Web Utilities',
  defaultDescription: 'Free online web utilities for hashing, encoding, decoding, encryption, JSON, XML, QR codes, text tools, and developer workflows.',
  defaultOgImage: 'https://ot.itisuniqueofficial.com/images/logo.svg',
  defaultRobots: 'index, follow',
  locale: 'en',
  themeColor: '#ffffff',
  twitterCard: 'summary',
  twitterCreator: '@iamjaydatt',
  author: {
    name: 'Jaydatt Khodave',
    url: 'https://jaydatt.pages.dev',
    x: 'https://x.com/iamjaydatt'
  },
  publisher: {
    name: 'Online Tools',
    url: 'https://ot.itisuniqueofficial.com/',
    logo: 'https://ot.itisuniqueofficial.com/images/logo.svg'
  },
  contactUrl: 'https://github.com/itisuniqueofficial-gh/online-tools/discussions',
  analytics: {
    gaMeasurementId: 'G-K37WFCN7YL',
    gtmContainerId: 'GTM-KMLBM5D2'
  }
};

export const pageOverrides = {
  'index.html': {
    title: seoConfig.defaultTitle,
    description: seoConfig.defaultDescription,
    robots: 'index, follow',
    pageType: 'home'
  },
  '404.html': {
    title: `Page Not Found - ${seoConfig.siteName}`,
    description: 'The page was not found. Use Online Tools to access free hashing, encoding, decoding, encryption, JSON, XML, QR code, and developer utilities.',
    robots: 'noindex, follow',
    pageType: 'notfound',
    includeInSitemap: false
  }
};
