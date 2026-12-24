'use client';
import { CustomerLanguageProvider, useCustomerLanguage } from './language-context';
import { BahcePageEffects } from './bahce-page-effects';
import catalogStyles from './catalog-template.module.css';
import type { CSSProperties, ReactNode } from 'react';
import { DEFAULT_EXPERIENCE, brandForeground, type MenuExperience } from '@/lib/menu/experience';
import { customerTheme, bahceAccentStyles } from '@/lib/menu/customer-experience';
function MenuShell({
  children,
  experience = DEFAULT_EXPERIENCE,
}: {
  children: ReactNode;
  experience?: MenuExperience;
}) {
  const context = useCustomerLanguage();
  return (
    <main
      lang={context?.language ?? experience.default_language}
      dir={(context?.language ?? experience.default_language) === 'ar' ? 'rtl' : 'ltr'}
      className={`public-menu-page ${customerTheme(experience)} ${catalogStyles.shell}`}
      style={
        {
          '--public-brand': experience.brand_color,
          '--public-brand-text': brandForeground(experience.brand_color),
          ...bahceAccentStyles(experience),
        } as CSSProperties
      }
    >
      {children}
      {experience.template === 'bahce' && <BahcePageEffects />}
    </main>
  );
}

export function PublicMenuShell({
  children,
  experience,
}: {
  children: ReactNode;
  experience?: MenuExperience;
}) {
  return (
    <CustomerLanguageProvider experience={experience}>
      <MenuShell experience={experience}>{children}</MenuShell>
    </CustomerLanguageProvider>
  );
}
