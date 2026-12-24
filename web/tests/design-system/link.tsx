import type { ComponentPropsWithRef } from 'react';
export default function Link({
  prefetch,
  ...props
}: ComponentPropsWithRef<'a'> & { prefetch?: boolean | null }) {
  void prefetch;
  return <a {...props} />;
}
