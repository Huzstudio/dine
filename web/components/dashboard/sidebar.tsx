'use client';
import styles from './sidebar.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';

import Link from '@/components/navigation/link';
import { usePathname } from '@/components/navigation/link';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Button, Icon, type IconName } from '@/components/ui';
import { AppLogo } from '@/components/applogo';

const links: { label: string; href: string; icon: IconName }[] = [
  {
    label: 'Ana sayfa',
    href: '/dine/dashboard',
    icon: 'Interface_essential_Home_Outlined',
  },
  { label: 'Menülerim', href: '/dine/dashboard/menu', icon: 'Interface_essential_Book_Outlined' },
];
const secondaryLinks: { label: string; href: string; icon: IconName }[] = [
  {
    label: 'Restoran bilgileri',
    href: '/dine/dashboard/restaurant',
    icon: 'Folder_Folder-information_Outlined',
  },
  { label: 'QR kod', href: '/dine/dashboard/apps/qr', icon: 'Layout_grid-4_Outlined' },
  {
    label: 'Alan adı',
    href: '/dine/dashboard/apps/domains',
    icon: 'Interface_essential_World_Outlined',
  },
];

export function Sidebar({ ready = false, paid = false }: { ready?: boolean; paid?: boolean }) {
  const t = useTranslations();
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileDrawer = useRef<HTMLDialogElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const drawer = mobileDrawer.current;
    const opener = mobileTrigger.current;
    if (!mobileOpen || !drawer) return;
    drawer.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const desktop = window.matchMedia('(min-width: 801px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      desktop.removeEventListener('change', closeOnDesktop);
      document.body.style.overflow = previousOverflow;
      drawer.close();
      opener?.focus({ preventScroll: true });
    };
  }, [mobileOpen]);
  const membershipLink = {
    label: 'Üyelik',
    href: '/dine/dashboard/membership',
    icon: 'Interface_essential_Space-Shuttle_Outlined' as IconName,
  };
  const navigationLinks = [...secondaryLinks, membershipLink];
  const mobileLinks = [...links, ...navigationLinks];
  return (
    <>
      <header className={componentClasses(styles, 'dashboard-mobile-bar')}>
        <Link
          href="/dine/dashboard"
          aria-label={t('Ana sayfa')}
          className={componentClasses(styles, 'dashboard-mobile-brand')}
        >
          <Image src="/brand/dine-logo-symbol-dark.svg" alt="Dine" width={48} height={48} />
          <span className={componentClasses(styles, 'dashboard-plan-badge')} data-paid={paid}>
            {paid ? 'PRO' : 'FREE'}
          </span>
        </Link>
        <span
          className={componentClasses(
            styles,
            `dashboard-mobile-mode ${ready ? 'dashboard-mobile-mode--live' : ''}`,
          )}
        >
          {ready ? t('Yayında') : t('Test Modu')}
        </span>
        <Button
          variant="ghost"
          iconOnly
          type="button"
          iconSize="large"
          className={componentClasses(styles, 'dashboard-mobile-menu-action')}
          ref={mobileTrigger}
          aria-label={mobileOpen ? t('Menüyü kapat') : t('Menüyü aç')}
          aria-expanded={mobileOpen}
          aria-controls="dashboard-mobile-navigation"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 6h16M4 12h16M4 18h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </Button>
      </header>
      {mobileOpen && (
        <dialog
          ref={mobileDrawer}
          className={componentClasses(styles, 'dashboard-mobile-drawer')}
          id="dashboard-mobile-navigation"
          aria-label={t('Ana gezinme')}
          onCancel={(event) => {
            event.preventDefault();
            setMobileOpen(false);
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const box = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < box.left ||
              event.clientX > box.right ||
              event.clientY < box.top ||
              event.clientY > box.bottom
            )
              setMobileOpen(false);
          }}
        >
          <div className={componentClasses(styles, 'dashboard-mobile-drawer-header')}>
            <Link
              href="/dine/dashboard"
              aria-label={t('Ana sayfa')}
              onClick={() => setMobileOpen(false)}
            >
              <AppLogo
                variant="wordmark"
                className={componentClasses(styles, 'dashboard-mobile-drawer-logo')}
              />
              <span className={componentClasses(styles, 'dashboard-plan-badge')} data-paid={paid}>
                {paid ? 'PRO' : 'FREE'}
              </span>
            </Link>
            <Button
              variant="ghost"
              iconOnly
              type="button"
              className={componentClasses(styles, 'dashboard-mobile-close-action')}
              aria-label={t('Menüyü kapat')}
              onClick={() => setMobileOpen(false)}
            >
              <Icon name="close" />
            </Button>
          </div>
          <nav
            className={componentClasses(styles, 'dashboard-mobile-drawer-links')}
            aria-label={t('Ana gezinme')}
          >
            {mobileLinks.map(({ label, href, icon }) => {
              const route = href.split('?')[0];
              const active =
                route === '/dine/dashboard'
                  ? pathname === route
                  : pathname === route || pathname.startsWith(`${route}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={componentClasses(styles, 'dashboard-mobile-drawer-link')}
                  data-active={active}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon
                    name={icon}
                    size={24}
                    className={componentClasses(
                      styles,
                      label === 'Üyelik' ? 'dashboard-membership-icon' : undefined,
                    )}
                  />
                  <span>{t(label)}</span>
                </Link>
              );
            })}
          </nav>
          <nav
            className={componentClasses(styles, 'dashboard-mobile-drawer-footer')}
            aria-label="Ayarlar"
          >
            <Link
              href="/dine/dashboard/settings"
              className={componentClasses(styles, 'dashboard-mobile-drawer-link')}
              onClick={() => setMobileOpen(false)}
            >
              <Icon name="Settings_Filled" size={24} />
              <span>{t('Settings')}</span>
            </Link>
          </nav>
        </dialog>
      )}
      <aside className={componentClasses(styles, 'dashboard-rail')} data-expanded={expanded}>
        <div className={componentClasses(styles, 'dashboard-rail-header')}>
          <Link
            href="/dine/dashboard"
            className={componentClasses(styles, 'dashboard-rail-brand')}
            aria-label={t('Ana sayfa')}
            aria-hidden={!expanded}
            tabIndex={expanded ? undefined : -1}
          >
            <AppLogo
              variant="wordmark"
              className={componentClasses(styles, 'dashboard-rail-logo')}
            />
            <span className={componentClasses(styles, 'dashboard-plan-badge')} data-paid={paid}>
              {paid ? 'PRO' : 'FREE'}
            </span>
          </Link>
          <button
            className={componentClasses(styles, 'dashboard-rail-toggle')}
            type="button"
            aria-label={expanded ? t('Gezinmeyi daralt') : t('Gezinmeyi genişlet')}
            aria-expanded={expanded}
            aria-controls="dashboard-primary-navigation"
            data-tooltip={expanded ? undefined : t('Gezinmeyi genişlet')}
            onClick={() => setExpanded((value) => !value)}
          >
            <Icon name="Interface_essential_Dashboard_Open" size={24} />
          </button>
        </div>
        <nav
          id="dashboard-primary-navigation"
          className={componentClasses(styles, 'dashboard-rail-links')}
          aria-label={t('Ana gezinme')}
        >
          {links.map(({ label, href, icon }) => {
            const active =
              href === '/dine/dashboard'
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-label={t(label)}
                data-tooltip={t(label)}
                data-highlighted={active}
                aria-current={active ? 'page' : undefined}
                className={componentClasses(styles, 'dashboard-rail-link')}
              >
                <Icon
                  name={icon}
                  size={24}
                  className={componentClasses(
                    styles,
                    label === 'Üyelik' ? 'dashboard-membership-icon' : undefined,
                  )}
                />
                <span>{t(label)}</span>
              </Link>
            );
          })}
          {navigationLinks.map(({ label, href, icon }) => {
            const route = href.split('?')[0];
            const active = pathname === route || pathname.startsWith(`${route}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-label={t(label)}
                data-tooltip={t(label)}
                aria-current={active ? 'page' : undefined}
                className={componentClasses(styles, 'dashboard-rail-link')}
              >
                <Icon name={icon} size={24} />
                <span>{t(label)}</span>
              </Link>
            );
          })}
        </nav>
        <nav
          className={componentClasses(styles, 'dashboard-rail-footer')}
          aria-label={t('Hesap ve ayarlar')}
        >
          <Link
            href="/dine/dashboard/settings"
            aria-label={t('Settings')}
            data-tooltip={t('Settings')}
            className={componentClasses(styles, 'dashboard-rail-link')}
          >
            <Icon name="Settings_Filled" size={24} />
            <span>{t('Settings')}</span>
          </Link>
        </nav>
      </aside>
    </>
  );
}
