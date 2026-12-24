// Test-only Next image adapter. Real media authorization remains a route acceptance concern.
import type { ComponentPropsWithoutRef } from 'react';
export default function FixtureImage({
  unoptimized,
  priority,
  fill,
  ...props
}: ComponentPropsWithoutRef<'img'> & {
  unoptimized?: boolean;
  priority?: boolean;
  fill?: boolean;
}) {
  void unoptimized;
  void priority;
  void fill;
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={props.alt ?? ''} />;
}
