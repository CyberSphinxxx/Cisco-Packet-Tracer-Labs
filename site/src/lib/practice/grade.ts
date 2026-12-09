import { formatIpv4, parseIpv4, parseIpv4Cidr } from '../tools/ipv4';
import { compressIpv6, parseIpv6, parseIpv6Cidr } from '../tools/ipv6';
import { domainLabel } from './blueprints';
import type {
  AttemptSummary,
  DomainScoreSummary,
  FieldGradeDetail,
  InputAnswer,
  ItemGradeResult,
  MatchingAnswer,
  MultiAnswer,
  OrderingAnswer,
  QuizItem,
  QuizResponse,
  QuizSet,
  SingleAnswer,
  StructuredAnswer,
  StructuredFieldFormat,
} from './types';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function normalizeCliTokens(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function gradeFormatValue(
  format: StructuredFieldFormat,
  rawActual: string,
  rawExpected: string,
  alternatives?: string[],
): { answered: boolean; valid: boolean; correct: boolean; error?: string } {
  const s = rawActual.trim();
  if (!s) return { answered: false, valid: true, correct: false };
  if (s.length > 2000) return { answered: true, valid: false, correct: false, error: 'Response exceeds maximum length.' };

  switch (format) {
    case 'ipv4': {
      const actual = parseIpv4(s);
      if (!actual.ok) return { answered: true, valid: false, correct: false, error: actual.message };
      const exp = parseIpv4(rawExpected);
      if (!exp.ok) return { answered: true, valid: false, correct: false, error: 'Invalid expected IPv4.' };
      return { answered: true, valid: true, correct: actual.data === exp.data };
    }
    case 'ipv4-cidr': {
      const actual = parseIpv4Cidr(s);
      if (!actual.ok) return { answered: true, valid: false, correct: false, error: actual.message };
      const exp = parseIpv4Cidr(rawExpected);
      if (!exp.ok) return { answered: true, valid: false, correct: false, error: 'Invalid expected IPv4 CIDR.' };
      const expectsCanonicalNetwork = exp.data.ip === exp.data.network;
      const correct = expectsCanonicalNetwork
        ? actual.data.ip === exp.data.network && actual.data.prefix === exp.data.prefix
        : actual.data.ip === exp.data.ip && actual.data.prefix === exp.data.prefix;
      return { answered: true, valid: true, correct };
    }
    case 'ipv6': {
      const actual = parseIpv6(s);
      if (!actual.ok) return { answered: true, valid: false, correct: false, error: actual.message };
      const exp = parseIpv6(rawExpected);
      if (!exp.ok) return { answered: true, valid: false, correct: false, error: 'Invalid expected IPv6.' };
      return { answered: true, valid: true, correct: actual.data === exp.data };
    }
    case 'ipv6-cidr': {
      const actual = parseIpv6Cidr(s);
      if (!actual.ok) return { answered: true, valid: false, correct: false, error: actual.message };
      const exp = parseIpv6Cidr(rawExpected);
      if (!exp.ok) return { answered: true, valid: false, correct: false, error: 'Invalid expected IPv6 CIDR.' };
      const expectsCanonicalNetwork = exp.data.ip === exp.data.network;
      const correct = expectsCanonicalNetwork
        ? actual.data.ip === exp.data.network && actual.data.prefix === exp.data.prefix
        : actual.data.ip === exp.data.ip && actual.data.prefix === exp.data.prefix;
      return { answered: true, valid: true, correct };
    }
    case 'integer': {
      if (!/^-?(0|[1-9][0-9]*)$/.test(s)) {
        return { answered: true, valid: false, correct: false, error: 'Enter an integer without commas or spaces.' };
      }
      return { answered: true, valid: true, correct: BigInt(s) === BigInt(rawExpected.trim()) };
    }
    case 'binary': {
      const clean = s.replace(/[\s.]+/g, '').replace(/^0[bB]/, '');
      if (!/^[01]{1,128}$/.test(clean)) {
        return { answered: true, valid: false, correct: false, error: 'Enter binary digits (0 and 1 only).' };
      }
      const expClean = rawExpected.trim().replace(/[\s.]+/g, '').replace(/^0[bB]/, '');
      return { answered: true, valid: true, correct: BigInt(`0b${clean}`) === BigInt(`0b${expClean}`) };
    }
    case 'text-exact': {
      const candidates = [rawExpected, ...(alternatives ?? [])].map((c) => c.trim());
      return { answered: true, valid: true, correct: candidates.includes(s) };
    }
    case 'cli-exact': {
      const normActual = normalizeCliTokens(s);
      const candidates = [rawExpected, ...(alternatives ?? [])].map(normalizeCliTokens);
      return { answered: true, valid: true, correct: candidates.includes(normActual) };
    }
    case 'choice': {
      return { answered: true, valid: true, correct: s === rawExpected.trim() };
    }
  }
}

export function formatExpectedDisplay(format: StructuredFieldFormat, rawExpected: string): string {
  const s = rawExpected.trim();
  if (format === 'ipv4') {
    const r = parseIpv4(s);
    return r.ok ? formatIpv4(r.data) : s;
  }
  if (format === 'ipv6') {
    const r = parseIpv6(s);
    return r.ok ? compressIpv6(r.data) : s;
  }
  return s;
}

export function gradeItem(item: QuizItem, response: QuizResponse | undefined): ItemGradeResult {
  const baseFail = (answered: boolean, invalid: boolean, validationError?: string): ItemGradeResult => ({
    itemId: item.id,
    answered,
    invalid,
    correct: false,
    partial: false,
    earnedPoints: 0,
    possiblePoints: item.points,
    ...(validationError ? { validationError } : {}),
  });

  if (response === undefined || response === null) {
    return baseFail(false, false);
  }

  switch (item.type) {
    case 'single': {
      if (!isPlainObject(response)) {
        return baseFail(false, true, 'Invalid single-choice response shape.');
      }
      const r = response as Record<string, unknown>;
      if (typeof r.optionId !== 'string') {
        return baseFail(false, true, 'Invalid single-choice response shape.');
      }
      if (!r.optionId) return baseFail(false, false);
      const optionIds = new Set((item.options ?? []).map((o) => o.id));
      if (!optionIds.has(r.optionId)) {
        return baseFail(true, true, `Unknown option ID "${r.optionId}".`);
      }
      const ans = item.answer as SingleAnswer;
      const correct = r.optionId === ans.optionId;
      return {
        itemId: item.id,
        answered: true,
        invalid: false,
        correct,
        partial: false,
        earnedPoints: correct ? item.points : 0,
        possiblePoints: item.points,
      };
    }

    case 'multi': {
      if (!isPlainObject(response)) {
        return baseFail(false, true, 'Invalid multi-select response shape.');
      }
      const r = response as Record<string, unknown>;
      if (!Array.isArray(r.optionIds)) {
        return baseFail(false, true, 'Invalid multi-select response shape.');
      }
      if (r.optionIds.length === 0) return baseFail(false, false);
      const optionIds = new Set((item.options ?? []).map((o) => o.id));
      const seen = new Set<string>();
      for (const oid of r.optionIds) {
        if (typeof oid !== 'string' || !optionIds.has(oid)) {
          return baseFail(true, true, `Unknown option ID "${String(oid)}".`);
        }
        if (seen.has(oid)) {
          return baseFail(true, true, `Duplicate option ID "${oid}".`);
        }
        seen.add(oid);
      }
      const ans = item.answer as MultiAnswer;
      const expectedSet = new Set(ans.optionIds);
      const correct = seen.size === expectedSet.size && [...expectedSet].every((id) => seen.has(id));
      return {
        itemId: item.id,
        answered: true,
        invalid: false,
        correct,
        partial: false,
        earnedPoints: correct ? item.points : 0,
        possiblePoints: item.points,
      };
    }

    case 'matching': {
      if (!isPlainObject(response)) {
        return baseFail(false, true, 'Invalid matching response shape.');
      }
      const r = response as Record<string, unknown>;
      if (!Array.isArray(r.pairs)) {
        return baseFail(false, true, 'Invalid matching response shape.');
      }
      if (r.pairs.length === 0) return baseFail(false, false);
      const leftIds = new Set((item.left ?? []).map((l) => l.id));
      const rightIds = new Set((item.right ?? []).map((rOpt) => rOpt.id));
      const seenLeft = new Set<string>();
      const seenRight = new Set<string>();
      const actualMap = new Map<string, string>();
      for (const pair of r.pairs) {
        if (!isPlainObject(pair) || typeof pair.leftId !== 'string' || typeof pair.rightId !== 'string') {
          return baseFail(true, true, 'Invalid pair entry.');
        }
        if (!leftIds.has(pair.leftId) || !rightIds.has(pair.rightId)) {
          return baseFail(true, true, 'Pair references unknown leftId or rightId.');
        }
        if (seenLeft.has(pair.leftId) || seenRight.has(pair.rightId)) {
          return baseFail(true, true, 'Duplicate leftId or rightId in matching pairs.');
        }
        seenLeft.add(pair.leftId);
        seenRight.add(pair.rightId);
        actualMap.set(pair.leftId, pair.rightId);
      }
      const ans = item.answer as MatchingAnswer;
      const correct =
        actualMap.size === ans.pairs.length &&
        ans.pairs.every((p) => actualMap.get(p.leftId) === p.rightId);
      return {
        itemId: item.id,
        answered: true,
        invalid: false,
        correct,
        partial: false,
        earnedPoints: correct ? item.points : 0,
        possiblePoints: item.points,
      };
    }

    case 'ordering': {
      if (!isPlainObject(response)) {
        return baseFail(false, true, 'Invalid ordering response shape.');
      }
      const r = response as Record<string, unknown>;
      if (!Array.isArray(r.optionIds)) {
        return baseFail(false, true, 'Invalid ordering response shape.');
      }
      if (r.optionIds.length === 0) return baseFail(false, false);
      const optionIds = new Set((item.options ?? []).map((o) => o.id));
      const seen = new Set<string>();
      for (const oid of r.optionIds) {
        if (typeof oid !== 'string' || !optionIds.has(oid) || seen.has(oid)) {
          return baseFail(true, true, `Invalid or duplicate ordering ID "${String(oid)}".`);
        }
        seen.add(oid);
      }
      const ans = item.answer as OrderingAnswer;
      const ordered = r.optionIds as unknown[];
      const correct =
        ordered.length === ans.optionIds.length &&
        ans.optionIds.every((id, idx) => ordered[idx] === id);
      return {
        itemId: item.id,
        answered: true,
        invalid: false,
        correct,
        partial: false,
        earnedPoints: correct ? item.points : 0,
        possiblePoints: item.points,
      };
    }

    case 'input': {
      if (typeof response !== 'string') {
        return baseFail(false, true, 'Input response must be a string.');
      }
      const ans = item.answer as InputAnswer;
      const res = gradeFormatValue(ans.format, response, ans.value, ans.alternatives);
      if (!res.answered) return baseFail(false, false);
      if (!res.valid) return baseFail(true, true, res.error);
      return {
        itemId: item.id,
        answered: true,
        invalid: false,
        correct: res.correct,
        partial: false,
        earnedPoints: res.correct ? item.points : 0,
        possiblePoints: item.points,
      };
    }

    case 'structured': {
      if (!isPlainObject(response)) {
        return baseFail(false, true, 'Structured response must be an object.');
      }
      const r = response as Record<string, unknown>;
      const fields = item.fields ?? [];
      const fieldIdSet = new Set(fields.map((f) => f.id));
      for (const key of Object.keys(r)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype' || !fieldIdSet.has(key)) {
          return baseFail(true, true, `Unknown structured field "${key}".`);
        }
        if (typeof r[key] !== 'string') {
          return baseFail(true, true, `Field "${key}" value must be a string.`);
        }
      }
      const ans = item.answer as StructuredAnswer;
      const details: FieldGradeDetail[] = [];
      let earnedPoints = 0;
      let anyAnswered = false;
      let anyInvalid = false;

      for (const field of fields) {
        const rawVal = r[field.id];
        const rawActual = typeof rawVal === 'string' ? rawVal : '';
        const expected = ans.values[field.id] ?? '';
        const alts = ans.alternatives?.[field.id];
        let res = gradeFormatValue(field.format, rawActual, expected, alts);
        if (field.format === 'choice' && res.answered) {
          const validChoiceIds = new Set((field.options ?? []).map((o) => o.id));
          if (!validChoiceIds.has(rawActual.trim())) {
            res = { answered: true, valid: false, correct: false, error: 'Unknown choice option.' };
          }
        }
        if (res.answered) anyAnswered = true;
        if (!res.valid) anyInvalid = true;
        const fieldEarned = res.correct ? field.points : 0;
        earnedPoints += fieldEarned;
        const expectedDisplay =
          field.format === 'choice'
            ? field.options?.find((o) => o.id === expected)?.text ?? expected
            : formatExpectedDisplay(field.format, expected);
        const actualDisplay =
          field.format === 'choice'
            ? field.options?.find((o) => o.id === rawActual.trim())?.text ?? rawActual.trim()
            : rawActual.trim();

        details.push({
          fieldId: field.id,
          label: field.label,
          answered: res.answered,
          valid: res.valid,
          correct: res.correct,
          earnedPoints: fieldEarned,
          possiblePoints: field.points,
          expectedDisplay,
          actualDisplay,
          ...(res.error ? { error: res.error } : {}),
        });
      }

      const correct = earnedPoints === item.points;
      const partial = !correct && earnedPoints > 0;
      return {
        itemId: item.id,
        answered: anyAnswered,
        invalid: anyInvalid,
        correct,
        partial,
        earnedPoints,
        possiblePoints: item.points,
        fieldDetails: details,
      };
    }
  }
}

export function gradeSet(
  set: QuizSet,
  responses: Record<string, QuizResponse>,
  durationMs: number,
  itemOrder?: string[],
): { itemGrades: Record<string, ItemGradeResult>; summary: AttemptSummary } {
  const orderedIds = itemOrder ?? set.items.map((i) => i.id);
  const itemMap = new Map(set.items.map((i) => [i.id, i]));
  const itemGrades: Record<string, ItemGradeResult> = {};

  let earnedPoints = 0;
  let possiblePoints = 0;
  let correctCount = 0;
  let partialCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const domainMap = new Map<
    string,
    { earnedPoints: number; possiblePoints: number; itemCount: number; correctCount: number }
  >();

  for (const id of orderedIds) {
    const item = itemMap.get(id);
    if (!item) continue;
    const g = gradeItem(item, responses[id]);
    itemGrades[id] = g;
    earnedPoints += g.earnedPoints;
    possiblePoints += g.possiblePoints;

    if (!g.answered) unansweredCount++;
    else if (g.correct) correctCount++;
    else if (g.partial) partialCount++;
    else incorrectCount++;

    if (item.primaryDomain) {
      const cur = domainMap.get(item.primaryDomain) ?? {
        earnedPoints: 0,
        possiblePoints: 0,
        itemCount: 0,
        correctCount: 0,
      };
      cur.earnedPoints += g.earnedPoints;
      cur.possiblePoints += g.possiblePoints;
      cur.itemCount += 1;
      if (g.correct) cur.correctCount += 1;
      domainMap.set(item.primaryDomain, cur);
    }
  }

  const domainBreakdown: DomainScoreSummary[] = [...domainMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([domainId, d]) => ({
      domainId,
      label: domainLabel(set.blueprint, domainId),
      earnedPoints: d.earnedPoints,
      possiblePoints: d.possiblePoints,
      itemCount: d.itemCount,
      correctCount: d.correctCount,
      accuracyPercent: d.possiblePoints > 0 ? Math.round((d.earnedPoints / d.possiblePoints) * 100) : 0,
    }));

  return {
    itemGrades,
    summary: {
      earnedPoints,
      possiblePoints,
      percent: possiblePoints > 0 ? Math.round((earnedPoints / possiblePoints) * 100) : 0,
      correctCount,
      partialCount,
      incorrectCount,
      unansweredCount,
      totalItems: orderedIds.length,
      durationMs: Math.max(0, durationMs),
      domainBreakdown,
    },
  };
}
