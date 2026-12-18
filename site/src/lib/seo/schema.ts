import { absolute } from '../seo';
import { SITE_NAME } from '../site';

export function publisherRef(site: URL | null) {
  return {
    '@type': 'Organization',
    name: SITE_NAME,
    sameAs: ['https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs'],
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
  const searchBase = site ? absolute(`${base.endsWith('/') ? base : `${base}/`}search/`, site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    ...(homeUrl ? { '@id': `${homeUrl}#website`, url: homeUrl } : {}),
    name: SITE_NAME,
    alternateName: 'itnetworking',
    description,
    inLanguage: 'en',
    publisher: publisherRef(site),
    ...(searchBase
      ? {
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${searchBase}?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        }
      : {}),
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
      itemListElement: opts.items.slice(0, 200).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        ...(opts.site ? { url: absolute(item.path, opts.site) } : {}),
      })),
    },
  };
}

export function courseSchema(opts: {
  name: string;
  description: string;
  pathname: string;
  site: URL | null;
  stepCount: number;
  about?: string;
}): Record<string, unknown> {
  const courseUrl = opts.site ? absolute(opts.pathname, opts.site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    ...(courseUrl ? { '@id': `${courseUrl}#course`, url: courseUrl } : {}),
    name: opts.name,
    description: opts.description,
    provider: publisherRef(opts.site),
    isAccessibleForFree: true,
    inLanguage: 'en',
    numberOfCredits: opts.stepCount,
    ...(opts.about ? { about: opts.about } : {}),
  };
}

export function faqPageSchema(items: { question: string; answer: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function definedTermSetSchema(opts: {
  name: string;
  description: string;
  pathname: string;
  site: URL | null;
  terms: { name: string; description: string; id: string }[];
}): Record<string, unknown> {
  const pageUrl = opts.site ? absolute(opts.pathname, opts.site) : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    ...(pageUrl ? { '@id': `${pageUrl}#glossary`, url: pageUrl } : {}),
    name: opts.name,
    description: opts.description,
    inLanguage: 'en',
    hasDefinedTerm: opts.terms.slice(0, 100).map((t) => ({
      '@type': 'DefinedTerm',
      name: t.name,
      description: t.description,
      ...(pageUrl ? { url: `${pageUrl}#${t.id}` } : {}),
    })),
  };
}
