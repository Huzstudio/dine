'use client';
import { customerHours } from '@/lib/menu/customer-experience';
import { useCustomerLabels } from './language-context';
import { type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui';
import type { BusinessInformation } from '@/lib/auth/business-information';
import { phoneHref } from '@/lib/auth/restaurant-settings';

function ContactRow({
  icon,
  tone,
  children,
  href,
}: {
  icon: IconName;
  tone: 'yellow' | 'cyan' | 'pink';
  children: ReactNode;
  href?: string;
}) {
  const content = (
    <>
      {icon === 'Interface_essential_Instagram_Outlined' ||
      icon === 'Interface_essential_Location_Outlined' ? (
        <svg
          className={`bahce-contact-icon bahce-contact-icon--${tone}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          {icon === 'Interface_essential_Instagram_Outlined' ? (
            <>
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4.1" />
            </>
          ) : (
            <>
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.6" />
            </>
          )}
        </svg>
      ) : (
        <Icon name={icon} size={30} className={`bahce-contact-icon bahce-contact-icon--${tone}`} />
      )}
      <span className="bahce-contact-text">{children}</span>
    </>
  );
  return href ? (
    <a
      className="bahce-contact-row"
      href={href}
      {...(href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {content}
    </a>
  ) : (
    <div className="bahce-contact-row">{content}</div>
  );
}

export function BahceFooter({ business }: { business: BusinessInformation }) {
  const labels = useCustomerLabels();
  const instagram = business.social_links.filter((link) => link.platform === 'Instagram');
  const otherLinks = business.social_links.filter((link) => link.platform !== 'Instagram');
  return (
    <footer className="bahce-footer" aria-label={labels.restaurant}>
      {instagram.map((link, index) => (
        <ContactRow
          key={`${link.url}-${index}`}
          icon="Interface_essential_Instagram_Outlined"
          tone="yellow"
          href={link.url}
        >
          @{new URL(link.url).pathname.split('/').filter(Boolean)[0] || 'Instagram'}
          <span className="public-sr-only"> {labels.instagramNewTab}</span>
        </ContactRow>
      ))}
      {(business.company_address || business.map_url) && (
        <ContactRow
          icon="Interface_essential_Location_Outlined"
          tone="cyan"
          href={business.map_url || undefined}
        >
          {business.company_address || labels.directions}
        </ContactRow>
      )}
      {otherLinks.map((link, index) => (
        <ContactRow
          key={`${link.platform}-${index}`}
          icon="Interface_essential_Calendar_Outlined"
          tone="pink"
          href={link.url}
        >
          {link.platform === 'İnternet adresi' || link.platform === 'Diğer'
            ? new URL(link.url).hostname.replace(/^www\./, '')
            : link.platform}
        </ContactRow>
      ))}
      {business.contact_phone && (
        <ContactRow
          icon="devices_iPhone_Outlined"
          tone="yellow"
          href={phoneHref(business.contact_phone)}
        >
          {business.contact_phone}
        </ContactRow>
      )}
      {business.contact_email && (
        <ContactRow
          icon="Interface_essential_Email-2_Outlined"
          tone="cyan"
          href={`mailto:${business.contact_email}`}
        >
          {business.contact_email}
        </ContactRow>
      )}
      {(business.opening_hours.length > 0 || business.working_hours) && (
        <ContactRow icon="Interface_essential_Clock_Outlined" tone="pink">
          {business.opening_hours.length > 0
            ? business.opening_hours
                .slice()
                .sort((a, b) => a.day - b.day)
                .map((day) => (
                  <span className="bahce-contact-line" key={day.day}>
                    {labels.weekdays[day.day]}: {customerHours(day, labels)}
                  </span>
                ))
            : business.working_hours}
        </ContactRow>
      )}
      {business.special_closures
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((day) => (
          <ContactRow key={day.date} icon="Interface_essential_Calendar_Outlined" tone="pink">
            <time dateTime={day.date}>{day.date}</time>: {labels.closed}
            {day.reason ? ` · ${day.reason}` : ''}
          </ContactRow>
        ))}
    </footer>
  );
}
