import { getPracticeRepository, toPublicSetPayload } from '../../../lib/practice/loader';

export function getStaticPaths() {
  const { published } = getPracticeRepository();
  return published.map((loaded) => ({
    params: { slug: loaded.set.slug },
    props: { loaded },
  }));
}

export function GET({ props }: { props: { loaded: ReturnType<typeof getPracticeRepository>['published'][number] } }) {
  return new Response(JSON.stringify(toPublicSetPayload(props.loaded)), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
