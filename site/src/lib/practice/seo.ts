import examples from '../../content/practice/study-examples.json';
import { BLUEPRINTS, KIND_LABELS, TRACK_META } from './blueprints';
import type { CatalogEntry } from './types';

export interface PracticeSetSeo {
  seoTitle: string;
  description: string;
  audience: string;
  gradingNote: string;
  illustrativeExample: {
    heading: string;
    prompt: string;
    walkthrough: string;
    exercise: string;
  };
}

const studyExamples: Record<string, PracticeSetSeo['illustrativeExample']> = examples;

export function buildPracticeSetSeo(entry: CatalogEntry): PracticeSetSeo {
  const kindLabel = KIND_LABELS[entry.kind];
  const trackLabel = TRACK_META[entry.track].label;
  const bpSuffix = entry.blueprint ? ` (${BLUEPRINTS[entry.blueprint].shortLabel})` : '';
  const seoTitle = `${entry.title}${bpSuffix} — ${entry.itemCount}-Item Practice ${kindLabel} | NetWaypoint`;

  const summary = entry.description.replaceAll('`', '').trim();
  const description = summary.length <= 165
    ? summary
    : `${entry.title}. Practice ${entry.itemCount} questions with local grading and explanations in about ${entry.estimatedMinutes} minutes.`;

  const audience =
    entry.track === 'ccna'
      ? `Learners preparing for ${entry.blueprint ? BLUEPRINTS[entry.blueprint].label : 'CCNA 200-301'} exam objectives using original browser-graded practice.`
      : entry.track === 'ccst' || entry.track === 'network-plus'
        ? `Learners preparing for ${trackLabel} with independent practice questions and explanations.`
        : entry.track === 'course'
          ? `Students reviewing ${trackLabel} milestones with independent course-aligned questions.`
          : `Students building hands-on fluency in ${entry.title} before or alongside Packet Tracer labs.`;

  const gradingNote =
    entry.track === 'skills' || entry.track === 'troubleshooting'
      ? 'Browser-graded structured/case tasks with illustrative CLI output and topologies (not live Cisco IOS emulation or an official PTSA exam). Pair with the linked Packet Tracer .pkt labs for full simulator practice.'
      : 'Graded locally in your browser with automatic IndexedDB progress saving. Original independent study material, not an official Cisco exam or pass guarantee.';

  const illustrativeExample = studyExamples[entry.id];
  if (!illustrativeExample) throw new Error(`Missing study example for ${entry.id}`);

  return { seoTitle, description, audience, gradingNote, illustrativeExample };
}
