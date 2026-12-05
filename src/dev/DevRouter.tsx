import { lazy, Suspense, type ComponentType } from 'react';

// Any file in ./pages becomes reachable at ?dev=<FileName> — agents add pages without touching this router.
const pages = import.meta.glob<{ default: ComponentType }>('./pages/*.tsx');

export function devPageName(): string | null {
  return new URLSearchParams(location.search).get('dev');
}

export function DevRouter({ name }: { name: string }) {
  const loader = pages[`./pages/${name}.tsx`];
  if (!loader) return <div style={{ padding: 24 }}>No dev page "{name}". Have: {Object.keys(pages).join(', ')}</div>;
  const Page = lazy(loader);
  return (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  );
}
