import { IPV4_TOOL_SEO } from './seo-content-ipv4';
import { IPV6_CISCO_TOOL_SEO } from './seo-content-ipv6-cisco';
import { PHASE16_TOOL_SEO } from './seo-content-phase16';
import { PHASE17_TOOL_SEO } from './seo-content-phase17';
import { UTIL_PRACTICE_TOOL_SEO } from './seo-content-util-practice';

export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolReferenceTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface ToolWorkedExample {
  scenario: string;
  inputs: { label: string; value: string }[];
  steps: string[];
  expectedOutputs: { label: string; value: string }[];
  note?: string;
}

export interface ToolSeoContent {
  slug: string;
  seoTitle: string;
  metaDescription: string;
  whenToUse: string;
  howToSteps: string[];
  workedExample: ToolWorkedExample;
  assumptionsAndEdgeCases: string[];
  referenceTable?: ToolReferenceTable;
  faqs?: ToolFaq[];
  relatedPracticeSlugs: string[];
  topicClusterSlug: string;
}

export const TOOL_SEO_CONTENT: Record<string, ToolSeoContent> = {
  ...IPV4_TOOL_SEO,
  ...IPV6_CISCO_TOOL_SEO,
  ...UTIL_PRACTICE_TOOL_SEO,
  ...PHASE16_TOOL_SEO,
  ...PHASE17_TOOL_SEO,
};

export function toolSeoBySlug(slug: string): ToolSeoContent | undefined {
  return TOOL_SEO_CONTENT[slug];
}
