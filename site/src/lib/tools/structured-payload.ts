import { parseDocument, stringify, isScalar, isAlias, isNode, isPair, visit } from 'yaml';
import type { ToolResult } from './types';

export interface JsonYamlConvertResult {
  formattedJson: string;
  yaml: string;
  rootType: string;
  warnings: string[];
}

// One document with a JSON-compatible tree. No references, tag-based type
// construction or expansion of aliases. Reject lossy numeric conversions.
export function convertJsonOrYaml(
  mode: 'json-to-yaml' | 'yaml-to-json',
  inputRaw: string,
): ToolResult<JsonYamlConvertResult> {
  if (!inputRaw.trim()) return { ok: false, message: 'Paste a JSON or YAML document.' };
  if (inputRaw.length > 32000) return { ok: false, message: 'Input exceeds 32,000 characters.' };
  try {
    let parsed: unknown;
    if (mode === 'json-to-yaml') {
      parsed = JSON.parse(inputRaw);
    } else {
      const doc = parseDocument(inputRaw, { version: '1.2', schema: 'core', uniqueKeys: true, prettyErrors: false });
      if (doc.errors.length || doc.warnings.length) throw new Error((doc.errors[0] ?? doc.warnings[0]).message);
      visit(doc, (_key, node, path) => {
        if (path.length > 100) throw new Error('Document nesting is too deep.');
        if (isAlias(node) || (isNode(node) && (node.tag || node.anchor)))
          throw new Error('Use plain values without YAML aliases, anchors or tags.');
        if (isPair(node) && (!isScalar(node.key) || typeof node.key.value !== 'string'))
          throw new Error('Quote non-string mapping keys for JSON.');
      });
      parsed = doc.toJS({ maxAliasCount: 0 });
    }
    function validate(value: unknown, depth: number): void {
      if (depth > 48) throw new Error('Use at most 48 nested levels.');
      if (
        typeof value === 'number' &&
        (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))
      )
        throw new Error('Quote large identifiers and use finite numbers within the safe integer range.');
      if (value && typeof value === 'object') for (const item of Object.values(value)) validate(item, depth + 1);
    }
    validate(parsed, 0);
    const formattedJson = JSON.stringify(parsed, null, 2);
    const yaml = mode === 'yaml-to-json' ? inputRaw : '---\n' + stringify(parsed, { lineWidth: 0 });
    const rootType = Array.isArray(parsed) ? 'Array' : parsed === null ? 'null' : typeof parsed;
    return { ok: true, data: { formattedJson, yaml, rootType, warnings: [] } };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Check the structure.';
    return { ok: false, message: `Invalid ${mode === 'json-to-yaml' ? 'JSON' : 'YAML'}. ${detail}` };
  }
}
