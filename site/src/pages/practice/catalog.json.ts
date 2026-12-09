import { getPracticeRepository } from '../../lib/practice/loader';

export function GET() {
  const { catalog } = getPracticeRepository();
  return new Response(JSON.stringify(catalog), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
