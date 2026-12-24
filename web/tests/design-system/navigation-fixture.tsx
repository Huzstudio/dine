import Link, { ApplicationAnchor, NavigationProvider } from '../../components/navigation/link';
import { ButtonLink } from '../../components/ui/button';
import { useState } from 'react';

export function NavigationFixture() {
  const [clicks, setClicks] = useState(0);
  const current = window.location.pathname + window.location.search;
  const dedicated = new URLSearchParams(window.location.search).has('dedicated');
  const href = dedicated ? `/dine${current}` : current;
  return (
    <NavigationProvider dedicatedHost={dedicated}>
      <input aria-label="Draft" defaultValue="unsaved" />
      <output aria-label="Clicks">{clicks}</output>
      <Link href={href} onClick={() => setClicks((value) => value + 1)}>
        Current client page
      </Link>
      <ApplicationAnchor href={href}>Current document page</ApplicationAnchor>
      <ButtonLink href={href}>Current button page</ButtonLink>
      <Link href={`${href}&filter=active`}>Different filter</Link>
      <Link href={`${href}#section`}>Section</Link>
      <Link href={href} target="_blank">
        New tab
      </Link>
      <ApplicationAnchor href={href} download>
        Download
      </ApplicationAnchor>
      <Link href="https://example.com">External</Link>
      <Link href="/different">Different page</Link>
      <Link href={href} onClick={(event) => event.preventDefault()}>
        Custom cancellation
      </Link>
    </NavigationProvider>
  );
}
