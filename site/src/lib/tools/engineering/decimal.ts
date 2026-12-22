import { check } from './model';

// Fixed decimal inputs for decisions that change at a threshold (e.g. a whole
// extra link). Keep exact ratios until display, including for tiny outages.
export const scale = 10n ** 9n;
export function scaled(value: string): bigint {
  const [whole, fraction = ''] = value.replace(/^-/, '').split('.');
  check(fraction.replace(/0+$/, '').length <= 9, 'Use up to nine decimal places.');
  const result = BigInt(whole || '0') * scale + BigInt(fraction.slice(0, 9).padEnd(9, '0'));
  return value.startsWith('-') ? -result : result;
}

export function formatRatio(n: bigint, d: bigint, digits: number): string {
  const unit = 10n ** BigInt(digits);
  const absolute = n < 0n ? -n : n;
  const rounded = (absolute * unit + d / 2n) / d;
  if (n && !rounded) return (n < 0n ? '>' : '<') + (n < 0n ? '-' : '') + '0.' + '0'.repeat(digits - 1) + '1';
  const tail = String(rounded % unit)
    .padStart(digits, '0')
    .replace(/0+$/, '');
  return (n < 0n ? '-' : '') + String(rounded / unit) + (tail ? '.' + tail : '');
}
