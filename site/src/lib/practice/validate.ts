import { parseIpv4, parseIpv4Cidr } from '../tools/ipv4';
import { parseIpv6, parseIpv6Cidr } from '../tools/ipv6';
import { BLUEPRINTS, hasBlueprintObjective } from './blueprints';
import type {
  InputAnswer,
  InputFormat,
  MatchingAnswer,
  MultiAnswer,
  OrderingAnswer,
  QuizExhibit,
  QuizItem,
  QuizSet,
  SingleAnswer,
  StructuredAnswer,
  StructuredFieldFormat,
} from './types';

export interface ValidationIssue {
  level: 'error' | 'warning';
  path: string;
  message: string;
}

export interface ValidateSetOptions {
  knownLabIds?: ReadonlySet<string>;
  knownToolSlugs?: ReadonlySet<string>;
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT_LEN = 20_000;
const DANGEROUS_HTML_RE =
  /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|base|form|input|button|img|a)\b|<[^>]+\bon[a-z]+\s*=|javascript\s*:/i;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function checkText(v: unknown, path: string, issues: ValidationIssue[], required = true): v is string {
  if (typeof v !== 'string') {
    if (required || v !== undefined) issues.push({ level: 'error', path, message: 'Must be a string.' });
    return false;
  }
  if (required && v.trim().length === 0) {
    issues.push({ level: 'error', path, message: 'Must not be empty.' });
    return false;
  }
  if (v.length > MAX_TEXT_LEN) {
    issues.push({ level: 'error', path, message: `Exceeds ${MAX_TEXT_LEN} characters.` });
    return false;
  }
  if (DANGEROUS_HTML_RE.test(v)) {
    issues.push({ level: 'error', path, message: 'Contains disallowed HTML or script markup.' });
    return false;
  }
  return true;
}

export function validateExpectedFormatValue(format: StructuredFieldFormat, value: string): string | null {
  const s = value.trim();
  if (!s) return 'Expected value must not be empty.';
  switch (format) {
    case 'ipv4': {
      const r = parseIpv4(s);
      return r.ok ? null : r.message;
    }
    case 'ipv4-cidr': {
      const r = parseIpv4Cidr(s);
      return r.ok ? null : r.message;
    }
    case 'ipv6': {
      const r = parseIpv6(s);
      return r.ok ? null : r.message;
    }
    case 'ipv6-cidr': {
      const r = parseIpv6Cidr(s);
      return r.ok ? null : r.message;
    }
    case 'integer': {
      if (!/^-?(0|[1-9][0-9]*)$/.test(s)) return 'Expected value must be a strict decimal integer.';
      return null;
    }
    case 'binary': {
      const clean = s.replace(/[\s.]+/g, '').replace(/^0[bB]/, '');
      if (!/^[01]{1,128}$/.test(clean)) return 'Expected value must be 1 to 128 binary digits.';
      return null;
    }
    case 'text-exact':
    case 'cli-exact':
    case 'choice':
      return null;
  }
}

function validateExhibit(exhibit: QuizExhibit, itemPath: string, issues: ValidationIssue[]) {
  if (!isPlainObject(exhibit)) {
    issues.push({ level: 'error', path: `${itemPath}.exhibit`, message: 'Exhibit must be an object.' });
    return;
  }
  checkText(exhibit.title, `${itemPath}.exhibit.title`, issues);
  if (!['code', 'table', 'topology', 'text'].includes(exhibit.kind)) {
    issues.push({ level: 'error', path: `${itemPath}.exhibit.kind`, message: `Invalid exhibit kind "${String(exhibit.kind)}".` });
    return;
  }
  if (exhibit.kind === 'code' || exhibit.kind === 'text') {
    checkText(exhibit.text, `${itemPath}.exhibit.text`, issues);
  } else if (exhibit.kind === 'table') {
    if (!Array.isArray(exhibit.columns) || exhibit.columns.length === 0) {
      issues.push({ level: 'error', path: `${itemPath}.exhibit.columns`, message: 'Table exhibit requires columns.' });
      return;
    }
    exhibit.columns.forEach((c, ci) => checkText(c, `${itemPath}.exhibit.columns[${ci}]`, issues));
    if (!Array.isArray(exhibit.rows) || exhibit.rows.length === 0) {
      issues.push({ level: 'error', path: `${itemPath}.exhibit.rows`, message: 'Table exhibit requires rows.' });
      return;
    }
    exhibit.rows.forEach((row, ri) => {
      if (!Array.isArray(row) || row.length !== exhibit.columns!.length) {
        issues.push({
          level: 'error',
          path: `${itemPath}.exhibit.rows[${ri}]`,
          message: `Row length must match columns length (${exhibit.columns!.length}).`,
        });
      } else {
        row.forEach((cell, ci) => checkText(cell, `${itemPath}.exhibit.rows[${ri}][${ci}]`, issues));
      }
    });
  } else if (exhibit.kind === 'topology') {
    checkText(exhibit.alt, `${itemPath}.exhibit.alt`, issues);
    if (!Array.isArray(exhibit.nodes) || exhibit.nodes.length === 0) {
      issues.push({ level: 'error', path: `${itemPath}.exhibit.nodes`, message: 'Topology exhibit requires nodes.' });
      return;
    }
    const nodeIds = new Set<string>();
    const validKinds = new Set(['pc', 'switch', 'router', 'server', 'firewall', 'ap', 'cloud', 'other']);
    exhibit.nodes.forEach((n, ni) => {
      if (!isPlainObject(n)) {
        issues.push({ level: 'error', path: `${itemPath}.exhibit.nodes[${ni}]`, message: 'Node must be an object.' });
        return;
      }
      if (typeof n.id !== 'string' || !SLUG_RE.test(n.id)) {
        issues.push({ level: 'error', path: `${itemPath}.exhibit.nodes[${ni}].id`, message: 'Invalid node id.' });
      } else if (nodeIds.has(n.id)) {
        issues.push({ level: 'error', path: `${itemPath}.exhibit.nodes[${ni}].id`, message: `Duplicate node id "${n.id}".` });
      } else {
        nodeIds.add(n.id);
      }
      checkText(n.label, `${itemPath}.exhibit.nodes[${ni}].label`, issues);
      if (!validKinds.has(n.kind)) {
        issues.push({ level: 'error', path: `${itemPath}.exhibit.nodes[${ni}].kind`, message: `Invalid node kind "${String(n.kind)}".` });
      }
    });
    if (!Array.isArray(exhibit.links)) {
      issues.push({ level: 'error', path: `${itemPath}.exhibit.links`, message: 'Topology exhibit requires links array.' });
    } else {
      exhibit.links.forEach((l, li) => {
        if (!isPlainObject(l)) {
          issues.push({ level: 'error', path: `${itemPath}.exhibit.links[${li}]`, message: 'Link must be an object.' });
          return;
        }
        if (!nodeIds.has(l.from)) {
          issues.push({ level: 'error', path: `${itemPath}.exhibit.links[${li}].from`, message: `Unknown node "${String(l.from)}".` });
        }
        if (!nodeIds.has(l.to)) {
          issues.push({ level: 'error', path: `${itemPath}.exhibit.links[${li}].to`, message: `Unknown node "${String(l.to)}".` });
        }
        checkText(l.label, `${itemPath}.exhibit.links[${li}].label`, issues);
      });
    }
  }
}

export function validateSet(raw: unknown, opts: ValidateSetOptions = {}): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!isPlainObject(raw)) {
    return [{ level: 'error', path: 'root', message: 'Set must be a JSON object.' }];
  }
  const set = raw as unknown as QuizSet;

  if (set.schemaVersion !== 1) {
    issues.push({ level: 'error', path: 'schemaVersion', message: 'schemaVersion must equal 1.' });
  }
  if (!Number.isInteger(set.setVersion) || set.setVersion < 1) {
    issues.push({ level: 'error', path: 'setVersion', message: 'setVersion must be an integer >= 1.' });
  }
  if (set.status !== 'draft' && set.status !== 'published') {
    issues.push({ level: 'error', path: 'status', message: 'status must be "draft" or "published".' });
  }
  if (typeof set.id !== 'string' || !SLUG_RE.test(set.id)) {
    issues.push({ level: 'error', path: 'id', message: 'id must be lowercase slug-safe.' });
  }
  if (typeof set.slug !== 'string' || !SLUG_RE.test(set.slug)) {
    issues.push({ level: 'error', path: 'slug', message: 'slug must be lowercase slug-safe.' });
  }
  checkText(set.title, 'title', issues);
  checkText(set.description, 'description', issues);
  checkText(set.provenance, 'provenance', issues);

  if (!['ccna', 'ccst', 'network-plus', 'course', 'topic', 'skills', 'troubleshooting'].includes(set.track)) {
    issues.push({ level: 'error', path: 'track', message: `Invalid track "${String(set.track)}".` });
  }
  if (!['mock', 'domain', 'course', 'drill', 'skills', 'case'].includes(set.kind)) {
    issues.push({ level: 'error', path: 'kind', message: `Invalid kind "${String(set.kind)}".` });
  }
  if (set.blueprint !== null && set.blueprint !== 'ccna-v1.1' && set.blueprint !== 'ccna-v2.0') {
    issues.push({ level: 'error', path: 'blueprint', message: 'blueprint must be null, "ccna-v1.1", or "ccna-v2.0".' });
  }
  if (set.track === 'ccna' && set.blueprint === null) {
    issues.push({ level: 'error', path: 'blueprint', message: 'CCNA sets must declare a blueprint ("ccna-v1.1" or "ccna-v2.0").' });
  }
  if (!['beginner', 'intermediate', 'advanced'].includes(set.difficulty)) {
    issues.push({ level: 'error', path: 'difficulty', message: 'Invalid difficulty.' });
  }
  if (!Number.isInteger(set.estimatedMinutes) || set.estimatedMinutes < 1 || set.estimatedMinutes > 240) {
    issues.push({ level: 'error', path: 'estimatedMinutes', message: 'estimatedMinutes must be an integer between 1 and 240.' });
  }
  if (typeof set.sourceAccessDate !== 'string' || !DATE_RE.test(set.sourceAccessDate)) {
    issues.push({ level: 'error', path: 'sourceAccessDate', message: 'sourceAccessDate must be YYYY-MM-DD.' });
  }

  const sourceKeys = new Set<string>();
  if (!isPlainObject(set.sources) || Object.keys(set.sources).length === 0) {
    issues.push({ level: 'error', path: 'sources', message: 'sources must contain at least one entry.' });
  } else {
    for (const [k, src] of Object.entries(set.sources)) {
      if (!SLUG_RE.test(k)) {
        issues.push({ level: 'error', path: `sources.${k}`, message: 'Source key must be slug-safe.' });
      }
      sourceKeys.add(k);
      if (!isPlainObject(src)) {
        issues.push({ level: 'error', path: `sources.${k}`, message: 'Source entry must be an object.' });
        continue;
      }
      checkText(src.title, `sources.${k}.title`, issues);
      if (typeof src.url !== 'string' || !src.url.startsWith('https://')) {
        issues.push({ level: 'error', path: `sources.${k}.url`, message: 'Source URL must begin with https://.' });
      } else {
        try {
          const parsed = new URL(src.url);
          if (parsed.protocol !== 'https:') {
            issues.push({ level: 'error', path: `sources.${k}.url`, message: 'Source URL protocol must be https:.' });
          }
        } catch {
          issues.push({ level: 'error', path: `sources.${k}.url`, message: 'Source URL is malformed.' });
        }
      }
    }
  }

  if (!Array.isArray(set.items) || set.items.length === 0 || set.items.length > 200) {
    issues.push({ level: 'error', path: 'items', message: 'items must be a non-empty array of at most 200 items.' });
    return issues;
  }

  const itemIds = new Set<string>();
  const domainCounts: Record<string, number> = {};
  const bpDomains = set.blueprint ? new Set(BLUEPRINTS[set.blueprint].domains.map((d) => d.id)) : null;

  set.items.forEach((item, idx) => {
    const p = `items[${idx}]`;
    if (!isPlainObject(item)) {
      issues.push({ level: 'error', path: p, message: 'Item must be an object.' });
      return;
    }
    if (typeof item.id !== 'string' || !SLUG_RE.test(item.id)) {
      issues.push({ level: 'error', path: `${p}.id`, message: 'Item id must be slug-safe.' });
    } else if (itemIds.has(item.id)) {
      issues.push({ level: 'error', path: `${p}.id`, message: `Duplicate item id "${item.id}".` });
    } else {
      itemIds.add(item.id);
    }

    checkText(item.prompt, `${p}.prompt`, issues);
    checkText(item.explanation, `${p}.explanation`, issues);

    if (!Number.isInteger(item.points) || item.points < 1 || item.points > 100) {
      issues.push({ level: 'error', path: `${p}.points`, message: 'points must be an integer 1..100.' });
    }
    if (!['beginner', 'intermediate', 'advanced'].includes(item.difficulty)) {
      issues.push({ level: 'error', path: `${p}.difficulty`, message: 'Invalid item difficulty.' });
    }
    if (!Array.isArray(item.sourceIds) || item.sourceIds.length === 0) {
      issues.push({ level: 'error', path: `${p}.sourceIds`, message: 'sourceIds must be non-empty.' });
    } else {
      const seenSrc = new Set<string>();
      for (const sid of item.sourceIds) {
        if (seenSrc.has(sid)) {
          issues.push({ level: 'error', path: `${p}.sourceIds`, message: `Duplicate sourceId "${sid}".` });
        }
        seenSrc.add(sid);
        if (!sourceKeys.has(sid)) {
          issues.push({ level: 'error', path: `${p}.sourceIds`, message: `Unknown sourceId "${sid}".` });
        }
      }
    }

    if (item.primaryDomain !== undefined) {
      if (bpDomains && !bpDomains.has(item.primaryDomain)) {
        issues.push({
          level: 'error',
          path: `${p}.primaryDomain`,
          message: `primaryDomain "${item.primaryDomain}" is invalid for blueprint ${set.blueprint}.`,
        });
      }
      domainCounts[item.primaryDomain] = (domainCounts[item.primaryDomain] ?? 0) + 1;
    } else if (set.track === 'ccna') {
      issues.push({ level: 'error', path: `${p}.primaryDomain`, message: 'CCNA items must specify primaryDomain.' });
    }

    if (item.objectiveRefs !== undefined) {
      if (!Array.isArray(item.objectiveRefs)) {
        issues.push({ level: 'error', path: `${p}.objectiveRefs`, message: 'objectiveRefs must be an array.' });
      } else {
        item.objectiveRefs.forEach((ref, ri) => {
          if (!isPlainObject(ref) || (ref.blueprint !== 'ccna-v1.1' && ref.blueprint !== 'ccna-v2.0')) {
            issues.push({ level: 'error', path: `${p}.objectiveRefs[${ri}]`, message: 'Invalid objectiveRef blueprint.' });
          } else if (checkText(ref.objective, `${p}.objectiveRefs[${ri}].objective`, issues) &&
                     !hasBlueprintObjective(ref.blueprint, ref.objective)) {
            issues.push({
              level: 'error', path: `${p}.objectiveRefs[${ri}].objective`,
              message: `Unknown objective "${ref.objective}" for ${ref.blueprint}.`,
            });
          }
        });
      }
    }

    if (item.relatedLabIds && opts.knownLabIds) {
      for (const lid of item.relatedLabIds) {
        if (!opts.knownLabIds.has(lid)) {
          issues.push({ level: 'error', path: `${p}.relatedLabIds`, message: `Unknown lab ID "${lid}".` });
        }
      }
    }
    if (item.relatedToolSlugs && opts.knownToolSlugs) {
      for (const tslug of item.relatedToolSlugs) {
        if (!opts.knownToolSlugs.has(tslug)) {
          issues.push({ level: 'error', path: `${p}.relatedToolSlugs`, message: `Unknown tool slug "${tslug}".` });
        }
      }
    }

    if (item.hints !== undefined) {
      if (!Array.isArray(item.hints)) {
        issues.push({ level: 'error', path: `${p}.hints`, message: 'hints must be an array.' });
      } else {
        item.hints.forEach((h, hi) => checkText(h, `${p}.hints[${hi}]`, issues));
      }
    }

    if (item.exhibit !== undefined) {
      validateExhibit(item.exhibit, p, issues);
    }

    if (!isPlainObject(item.answer)) {
      issues.push({ level: 'error', path: `${p}.answer`, message: 'answer must be an object.' });
      return;
    }

    validateItemAnswer(item, p, issues);
  });

  if (set.relatedLabIds && opts.knownLabIds) {
    for (const lid of set.relatedLabIds) {
      if (!opts.knownLabIds.has(lid)) {
        issues.push({ level: 'error', path: 'relatedLabIds', message: `Unknown lab ID "${lid}".` });
      }
    }
  }
  if (set.relatedToolSlugs && opts.knownToolSlugs) {
    for (const tslug of set.relatedToolSlugs) {
      if (!opts.knownToolSlugs.has(tslug)) {
        issues.push({ level: 'error', path: 'relatedToolSlugs', message: `Unknown tool slug "${tslug}".` });
      }
    }
  }

  if (set.track === 'ccna' && set.kind === 'mock' && set.blueprint) {
    const bp = BLUEPRINTS[set.blueprint];
    if (set.items.length !== bp.mockItems) {
      issues.push({
        level: 'error',
        path: 'items',
        message: `${bp.label} mock exam requires ${bp.mockItems} items, found ${set.items.length}.`,
      });
    }
    if (set.estimatedMinutes !== bp.mockMinutes) {
      issues.push({
        level: 'error',
        path: 'estimatedMinutes',
        message: `${bp.label} mock exam default duration must be ${bp.mockMinutes} minutes.`,
      });
    }
    for (const item of set.items) {
      if (item.points !== 1) {
        issues.push({
          level: 'error',
          path: `items[${item.id}].points`,
          message: 'Mock exam items must each be worth 1 point.',
        });
      }
    }
    for (const dom of bp.domains) {
      const actual = domainCounts[dom.id] ?? 0;
      if (actual !== dom.mockCount) {
        issues.push({
          level: 'error',
          path: 'items',
          message: `Mock ${set.blueprint} domain ${dom.id} (${dom.label}) requires ${dom.mockCount} items, found ${actual}.`,
        });
      }
    }
  }

  return issues;
}

function validateOptionsArray(
  options: QuizItem['options'],
  path: string,
  issues: ValidationIssue[],
): Set<string> {
  const ids = new Set<string>();
  const texts = new Set<string>();
  if (!Array.isArray(options) || options.length < 2 || options.length > 16) {
    issues.push({ level: 'error', path, message: 'Must provide 2 to 16 options.' });
    return ids;
  }
  options.forEach((opt, i) => {
    if (!isPlainObject(opt)) {
      issues.push({ level: 'error', path: `${path}[${i}]`, message: 'Option must be an object.' });
      return;
    }
    if (typeof opt.id !== 'string' || !SLUG_RE.test(opt.id)) {
      issues.push({ level: 'error', path: `${path}[${i}].id`, message: 'Invalid option id.' });
    } else if (ids.has(opt.id)) {
      issues.push({ level: 'error', path: `${path}[${i}].id`, message: `Duplicate option id "${opt.id}".` });
    } else {
      ids.add(opt.id);
    }
    if (checkText(opt.text, `${path}[${i}].text`, issues)) {
      const norm = opt.text.trim().toLowerCase();
      if (texts.has(norm)) {
        issues.push({ level: 'error', path: `${path}[${i}].text`, message: `Duplicate option text "${opt.text}".` });
      }
      texts.add(norm);
    }
  });
  return ids;
}

function validateItemAnswer(item: QuizItem, p: string, issues: ValidationIssue[]) {
  switch (item.type) {
    case 'single': {
      const ids = validateOptionsArray(item.options, `${p}.options`, issues);
      const ans = item.answer as SingleAnswer;
      if (typeof ans.optionId !== 'string' || !ids.has(ans.optionId)) {
        issues.push({ level: 'error', path: `${p}.answer.optionId`, message: 'answer.optionId must match an option.' });
      }
      break;
    }
    case 'multi': {
      const ids = validateOptionsArray(item.options, `${p}.options`, issues);
      const ans = item.answer as MultiAnswer;
      if (!Number.isInteger(item.selectCount) || item.selectCount! < 2) {
        issues.push({ level: 'error', path: `${p}.selectCount`, message: 'selectCount must be an integer >= 2.' });
      } else if (item.options && item.selectCount! >= item.options.length) {
        issues.push({ level: 'error', path: `${p}.selectCount`, message: 'selectCount must be strictly less than options.length.' });
      }
      if (!Array.isArray(ans.optionIds) || ans.optionIds.length < 2) {
        issues.push({ level: 'error', path: `${p}.answer.optionIds`, message: 'answer.optionIds must contain at least 2 IDs.' });
        break;
      }
      if (item.selectCount !== undefined && ans.optionIds.length !== item.selectCount) {
        issues.push({ level: 'error', path: `${p}.answer.optionIds`, message: 'answer.optionIds length must equal selectCount.' });
      }
      const seen = new Set<string>();
      for (const oid of ans.optionIds) {
        if (seen.has(oid)) {
          issues.push({ level: 'error', path: `${p}.answer.optionIds`, message: `Duplicate answer id "${oid}".` });
        }
        seen.add(oid);
        if (!ids.has(oid)) {
          issues.push({ level: 'error', path: `${p}.answer.optionIds`, message: `Unknown optionId "${oid}".` });
        }
      }
      break;
    }
    case 'matching': {
      const leftIds = validateOptionsArray(item.left, `${p}.left`, issues);
      const rightIds = validateOptionsArray(item.right, `${p}.right`, issues);
      if (item.left && item.right && item.left.length !== item.right.length) {
        issues.push({ level: 'error', path: p, message: 'Matching v1 requires equal left and right counts (1-to-1 bijection).' });
      }
      const ans = item.answer as MatchingAnswer;
      if (!Array.isArray(ans.pairs) || ans.pairs.length !== leftIds.size) {
        issues.push({ level: 'error', path: `${p}.answer.pairs`, message: 'answer.pairs must map every left item once.' });
        break;
      }
      const seenL = new Set<string>();
      const seenR = new Set<string>();
      for (const pair of ans.pairs) {
        if (!isPlainObject(pair) || !leftIds.has(pair.leftId) || !rightIds.has(pair.rightId)) {
          issues.push({ level: 'error', path: `${p}.answer.pairs`, message: 'Pair references unknown leftId or rightId.' });
          continue;
        }
        if (seenL.has(pair.leftId) || seenR.has(pair.rightId)) {
          issues.push({ level: 'error', path: `${p}.answer.pairs`, message: 'Pairs must form a one-to-one bijection.' });
        }
        seenL.add(pair.leftId);
        seenR.add(pair.rightId);
      }
      break;
    }
    case 'ordering': {
      const ids = validateOptionsArray(item.options, `${p}.options`, issues);
      const ans = item.answer as OrderingAnswer;
      if (!Array.isArray(ans.optionIds) || ans.optionIds.length !== ids.size) {
        issues.push({ level: 'error', path: `${p}.answer.optionIds`, message: 'Ordering answer must include every option once.' });
        break;
      }
      const seen = new Set<string>();
      for (const oid of ans.optionIds) {
        if (seen.has(oid) || !ids.has(oid)) {
          issues.push({ level: 'error', path: `${p}.answer.optionIds`, message: `Invalid or duplicate ordering id "${oid}".` });
        }
        seen.add(oid);
      }
      break;
    }
    case 'input': {
      const ans = item.answer as InputAnswer;
      const validFormats: InputFormat[] = ['ipv4', 'ipv6', 'ipv4-cidr', 'ipv6-cidr', 'integer', 'binary', 'text-exact'];
      if (!validFormats.includes(ans.format)) {
        issues.push({ level: 'error', path: `${p}.answer.format`, message: `Invalid input format "${String(ans.format)}".` });
        break;
      }
      if (checkText(ans.value, `${p}.answer.value`, issues)) {
        const err = validateExpectedFormatValue(ans.format, ans.value);
        if (err) issues.push({ level: 'error', path: `${p}.answer.value`, message: err });
      }
      if (ans.alternatives !== undefined) {
        if (!Array.isArray(ans.alternatives)) {
          issues.push({ level: 'error', path: `${p}.answer.alternatives`, message: 'alternatives must be an array.' });
        } else {
          ans.alternatives.forEach((alt, ai) => checkText(alt, `${p}.answer.alternatives[${ai}]`, issues));
        }
      }
      break;
    }
    case 'structured': {
      if (!Array.isArray(item.fields) || item.fields.length === 0 || item.fields.length > 30) {
        issues.push({ level: 'error', path: `${p}.fields`, message: 'structured item requires 1 to 30 fields.' });
        break;
      }
      const ans = item.answer as StructuredAnswer;
      if (!isPlainObject(ans.values)) {
        issues.push({ level: 'error', path: `${p}.answer.values`, message: 'structured answer requires values object.' });
        break;
      }
      const validFormats: StructuredFieldFormat[] = [
        'ipv4', 'ipv6', 'ipv4-cidr', 'ipv6-cidr', 'integer', 'binary', 'text-exact', 'choice', 'cli-exact',
      ];
      const fieldIds = new Set<string>();
      let sumPoints = 0;
      item.fields.forEach((f, fi) => {
        const fp = `${p}.fields[${fi}]`;
        if (!isPlainObject(f)) {
          issues.push({ level: 'error', path: fp, message: 'Field must be an object.' });
          return;
        }
        if (typeof f.id !== 'string' || !SLUG_RE.test(f.id)) {
          issues.push({ level: 'error', path: `${fp}.id`, message: 'Invalid field id.' });
        } else if (fieldIds.has(f.id)) {
          issues.push({ level: 'error', path: `${fp}.id`, message: `Duplicate field id "${f.id}".` });
        } else {
          fieldIds.add(f.id);
        }
        checkText(f.label, `${fp}.label`, issues);
        if (!validFormats.includes(f.format)) {
          issues.push({ level: 'error', path: `${fp}.format`, message: `Invalid field format "${String(f.format)}".` });
        }
        if (!Number.isInteger(f.points) || f.points < 1) {
          issues.push({ level: 'error', path: `${fp}.points`, message: 'Field points must be an integer >= 1.' });
        } else {
          sumPoints += f.points;
        }
        const expected = ans.values[f.id];
        if (typeof expected !== 'string' || expected.trim().length === 0) {
          issues.push({ level: 'error', path: `${p}.answer.values.${f.id}`, message: 'Missing expected value for field.' });
        } else if (f.format === 'choice') {
          const optIds = validateOptionsArray(f.options, `${fp}.options`, issues);
          if (!optIds.has(expected)) {
            issues.push({ level: 'error', path: `${p}.answer.values.${f.id}`, message: `Expected choice "${expected}" is not in field options.` });
          }
        } else {
          const err = validateExpectedFormatValue(f.format, expected);
          if (err) issues.push({ level: 'error', path: `${p}.answer.values.${f.id}`, message: err });
        }
      });
      if (sumPoints !== item.points) {
        issues.push({
          level: 'error',
          path: `${p}.points`,
          message: `Sum of field points (${sumPoints}) must equal item points (${item.points}).`,
        });
      }
      break;
    }
    default:
      issues.push({ level: 'error', path: `${p}.type`, message: `Unknown item type "${String(item.type)}".` });
  }
}

export function hasErrors(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.level === 'error');
}

export function normalizeStem(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s./:-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface DuplicateStemFinding {
  kind: 'exact' | 'near';
  a: { setSlug: string; itemId: string; prompt: string };
  b: { setSlug: string; itemId: string; prompt: string };
  similarity: number;
}

export function detectDuplicateStems(sets: QuizSet[]): DuplicateStemFinding[] {
  const findings: DuplicateStemFinding[] = [];
  const exactMap = new Map<string, { setSlug: string; itemId: string; prompt: string }>();
  const allItems: { setSlug: string; itemId: string; prompt: string; tokens: Set<string> }[] = [];

  for (const s of sets) {
    for (const item of s.items) {
      const norm = normalizeStem(item.prompt);
      const prev = exactMap.get(norm);
      if (prev) {
        findings.push({
          kind: 'exact',
          a: prev,
          b: { setSlug: s.slug, itemId: item.id, prompt: item.prompt },
          similarity: 1,
        });
      } else {
        exactMap.set(norm, { setSlug: s.slug, itemId: item.id, prompt: item.prompt });
      }
      const tokens = new Set(norm.split(' ').filter((w) => w.length > 2));
      if (tokens.size >= 6) {
        allItems.push({ setSlug: s.slug, itemId: item.id, prompt: item.prompt, tokens });
      }
    }
  }

  for (let i = 0; i < allItems.length; i++) {
    const a = allItems[i];
    for (let j = i + 1; j < allItems.length; j++) {
      const b = allItems[j];
      if (a.setSlug === b.setSlug && a.itemId === b.itemId) continue;
      if (normalizeStem(a.prompt) === normalizeStem(b.prompt)) continue;
      let inter = 0;
      for (const t of a.tokens) if (b.tokens.has(t)) inter++;
      const union = a.tokens.size + b.tokens.size - inter;
      const sim = union > 0 ? inter / union : 0;
      if (sim >= 0.85) {
        findings.push({
          kind: 'near',
          a: { setSlug: a.setSlug, itemId: a.itemId, prompt: a.prompt },
          b: { setSlug: b.setSlug, itemId: b.itemId, prompt: b.prompt },
          similarity: Number(sim.toFixed(2)),
        });
      }
    }
  }
  return findings;
}

export function validateCatalogUniqueness(sets: QuizSet[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ids = new Map<string, string>();
  const slugs = new Map<string, string>();
  for (const s of sets) {
    if (ids.has(s.id)) {
      issues.push({ level: 'error', path: s.slug, message: `Duplicate set id "${s.id}" (already in ${ids.get(s.id)}).` });
    } else {
      ids.set(s.id, s.slug);
    }
    if (slugs.has(s.slug)) {
      issues.push({ level: 'error', path: s.slug, message: `Duplicate set slug "${s.slug}".` });
    } else {
      slugs.set(s.slug, s.id);
    }
  }
  return issues;
}
