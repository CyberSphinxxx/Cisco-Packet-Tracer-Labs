import { absolute } from '../seo';
import { SITE_NAME } from '../site';

export function publisherRef(site: URL | null) {
  return {
    '@type': 'Organization',
    name: SITE_NAME,
    ...(site
      ? {
          url: absolute('/', site),
          logo: {
            '@type': 'ImageObject',
            url: absolute('/brand/app-icon-512.png', site),
            width: 512,
            height: 512,
          },
        }
      : {}),
  };
}

export function websiteSchema(site: URL | null, base: string, description: string): Record<string, unknown> {
  const homeUrl = site ? absolute(base, site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    ...(homeUrl ? { '@id': `${homeUrl}#website`, url: homeUrl } : {}),
    name: SITE_NAME,
    alternateName: 'itnetworking',
    description,
    inLanguage: 'en',
    publisher: publisherRef(site),
  };
}

export function webApplicationSchema(opts: {
  name: string;
  description: string;
  pathname: string;
  site: URL | null;
  category?: string;
}): Record<string, unknown> {
  const appUrl = opts.site ? absolute(opts.pathname, opts.site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    ...(appUrl ? { '@id': `${appUrl}#app`, url: appUrl } : {}),
    name: opts.name,
    description: opts.description,
    applicationCategory: opts.category ?? 'NetworkingApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires a modern browser with JavaScript enabled for interactive calculation.',
    isAccessibleForFree: true,
    inLanguage: 'en',
    publisher: publisherRef(opts.site),
  };
}

export function techArticleSchema(opts: {
  headline: string;
  description: string;
  pathname: string;
  site: URL | null;
  dateModified?: string | null;
  about?: string;
}): Record<string, unknown> {
  const articleUrl = opts.site ? absolute(opts.pathname, opts.site) : null;
  const validDate = opts.dateModified && /^\d{4}-\d{2}-\d{2}$/.test(opts.dateModified) ? opts.dateModified : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    ...(articleUrl ? { '@id': `${articleUrl}#article`, url: articleUrl } : {}),
    headline: opts.headline,
    description: opts.description,
    inLanguage: 'en',
    isAccessibleForFree: true,
    ...(opts.about ? { about: opts.about } : {}),
    ...(validDate ? { dateModified: validDate } : {}),
    publisher: publisherRef(opts.site),
  };
}

export function quizLandingSchema(opts: {
  name: string;
  description: string;
  pathname: string;
  site: URL | null;
  itemCount: number;
  estimatedMinutes: number;
  difficulty: string;
  educationalAlignment?: string | null;
}): Record<string, unknown> {
  const quizUrl = opts.site ? absolute(opts.pathname, opts.site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': ['LearningResource', 'Quiz'],
    ...(quizUrl ? { '@id': `${quizUrl}#quiz`, url: quizUrl } : {}),
    name: opts.name,
    description: opts.description,
    learningResourceType: 'Practice assessment',
    educationalLevel: opts.difficulty,
    numberOfQuestions: opts.itemCount,
    timeRequired: `PT${opts.estimatedMinutes}M`,
    inLanguage: 'en',
    isAccessibleForFree: true,
    ...(opts.educationalAlignment ? { about: opts.educationalAlignment } : {}),
    publisher: publisherRef(opts.site),
  };
}

export function collectionPageSchema(opts: {
  name: string;
  description: string;
  pathname: string;
  site: URL | null;
  items: { name: string; path: string }[];
}): Record<string, unknown> {
  const colUrl = opts.site ? absolute(opts.pathname, opts.site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    ...(colUrl ? { '@id': `${colUrl}#collection`, url: colUrl } : {}),
    name: opts.name,
    description: opts.description,
    inLanguage: 'en',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.slice(0, 50).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        ...(opts.site ? { url: absolute(item.path, opts.site) } : {}),
      })),
    },
  };
}
