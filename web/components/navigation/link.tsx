'use client';

import NextLink from 'next/link';
import { useRouter as useNextRouter, usePathname as useNextPathname } from 'next/navigation';
import {
  createContext,
  useContext,
  useMemo,
  type ComponentProps,
  type ComponentPropsWithRef,
  type ReactNode,
  type MouseEvent,
} from 'react';
import { authorizationEntryPath } from '@/lib/auth/policy';
import { applicationPath } from '@/lib/domains/navigation';

const DedicatedHost = createContext(false);

export function NavigationProvider({
  dedicatedHost,
  children,
}: {
  dedicatedHost: boolean;
  children: ReactNode;
}) {
  return <DedicatedHost.Provider value={dedicatedHost}>{children}</DedicatedHost.Provider>;
}

function resolveHref(href: ComponentProps<typeof NextLink>['href'], dedicated: boolean) {
  if (typeof href !== 'string' && (href.protocol || href.host || href.hostname)) return href;
  return typeof href === 'string'
    ? applicationPath(href, dedicated)
    : typeof href.pathname === 'string'
      ? { ...href, pathname: applicationPath(href.pathname, dedicated) }
      : href;
}

/** Keep ordinary same-document clicks idle without changing native link semantics. */
function preventCurrentPageNavigation(event: MouseEvent<HTMLAnchorElement>) {
  const anchor = event.currentTarget;
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    anchor.hasAttribute('download') ||
    (anchor.target && anchor.target !== '_self') ||
    !anchor.hasAttribute('href')
  )
    return;
  const destination = new URL(anchor.href);
  // Hash links may intentionally scroll to a section, even on the current URL.
  if (!destination.hash && destination.href === window.location.href) event.preventDefault();
}

export default function Link({ href, as, onClick, ...props }: ComponentProps<typeof NextLink>) {
  const dedicated = useContext(DedicatedHost);
  return (
    <NextLink
      {...props}
      href={resolveHref(href, dedicated)}
      prefetch={
        authorizationEntryPath(typeof href === 'string' ? href : (href.pathname ?? ''))
          ? false
          : props.prefetch
      }
      as={as ? resolveHref(as, dedicated) : undefined}
      onClick={(event) => {
        onClick?.(event);
        preventCurrentPageNavigation(event);
      }}
    />
  );
}

export function ApplicationAnchor({ href, onClick, ...props }: ComponentPropsWithRef<'a'>) {
  const dedicated = useContext(DedicatedHost);
  return (
    <a
      {...props}
      href={href ? applicationPath(href, dedicated) : href}
      onClick={(event) => {
        onClick?.(event);
        preventCurrentPageNavigation(event);
      }}
    />
  );
}

export function useRouter() {
  const router = useNextRouter();
  const dedicated = useContext(DedicatedHost);
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        router.push(applicationPath(href, dedicated), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(applicationPath(href, dedicated), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) =>
        router.prefetch(applicationPath(href, dedicated), options),
    }),
    [router, dedicated],
  );
}

/** Feature matching continues to use the internal mount, regardless of browser URL. */
export function usePathname() {
  const pathname = useNextPathname();
  const dedicated = useContext(DedicatedHost);
  if (!dedicated || pathname === '/dine' || pathname.startsWith('/dine/')) return pathname;
  return pathname === '/' ? '/dine' : `/dine${pathname}`;
}
