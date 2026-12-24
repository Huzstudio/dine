'use client';
import { customerHours } from '@/lib/menu/customer-experience';
import { useCustomerLabels } from './language-context';
import { isCatalogTemplate } from '@/lib/menu/templates';
import catalogStyles from './catalog-template.module.css';
import type { BusinessInformation } from '@/lib/auth/business-information';
import { phoneHref } from '@/lib/auth/restaurant-settings';
import { Text } from '@/components/ui';
import { PublicImage } from './media';
import { BahceFooter } from './bahce-footer';
import type { MenuExperience } from '@/lib/menu/experience';
export function RestaurantHeader({
  business,
  mediaBasePath = '/media',
}: {
  business: BusinessInformation;
  mediaBasePath?: string;
}) {
  const labels = useCustomerLabels();
  return (
    <header className="public-restaurant-header">
      {business.cover_key && (
        <PublicImage
          src={`${mediaBasePath}/cover`}
          alt={`${business.company_name} — ${labels.cover}`}
          width={1280}
          priority
          className="public-cover"
        />
      )}
      <div className="public-restaurant-intro">
        {business.logo_key && (
          <PublicImage
            src={`${mediaBasePath}/logo`}
            alt={`${business.company_name} — ${labels.logo}`}
            width={320}
            priority
            className="public-logo"
          />
        )}
        <div>
          <Text as="h1" variant="heading">
            {business.company_name}
          </Text>
          {business.company_title && (
            <p className="public-restaurant-title">{business.company_title}</p>
          )}
        </div>
      </div>
      {business.company_description && (
        <p className="public-restaurant-description public-preserve-lines">
          {business.company_description}
        </p>
      )}
    </header>
  );
}
export function RestaurantInformation({
  business,
  template,
}: {
  business: BusinessInformation;
  template?: MenuExperience['template'];
}) {
  const labels = useCustomerLabels();
  if (
    !business.company_address &&
    !business.working_hours &&
    !business.social_links.length &&
    !business.contact_phone &&
    !business.contact_email &&
    !business.map_url &&
    !business.opening_hours.length &&
    !business.special_closures.length
  )
    return null;
  if (template && isCatalogTemplate(template))
    return (
      <footer
        className={catalogStyles.footer}
        data-template={template}
        aria-label={labels.restaurant}
      >
        <nav aria-label={labels.contact}>
          {business.social_links.map((link, index) => (
            <a key={index} href={link.url} target="_blank" rel="noopener noreferrer">
              {link.platform === 'İnternet adresi'
                ? labels.website
                : link.platform === 'Diğer'
                  ? labels.other
                  : link.platform}
            </a>
          ))}
          {business.contact_phone && (
            <a href={phoneHref(business.contact_phone)}>{business.contact_phone}</a>
          )}
          {business.contact_email && (
            <a href={`mailto:${business.contact_email}`}>{business.contact_email}</a>
          )}
          {business.map_url && (
            <a href={business.map_url} target="_blank" rel="noopener noreferrer">
              {labels.directions}
            </a>
          )}
        </nav>
        {business.company_address && <p>{business.company_address}</p>}
        {business.working_hours && <p>{business.working_hours}</p>}
      </footer>
    );
  if (template === 'bahce') return <BahceFooter business={business} />;
  return (
    <footer className="public-restaurant-info" aria-labelledby="restaurant-info-title">
      <Text as="h2" variant="heading" id="restaurant-info-title">
        {labels.restaurant}
      </Text>
      <nav aria-label={labels.contact} className="qr-downloads">
        {business.contact_phone && (
          <a className="menu-link-button" href={phoneHref(business.contact_phone)}>
            {labels.call}
          </a>
        )}
        {business.contact_email && (
          <a className="menu-link-button" href={`mailto:${business.contact_email}`}>
            {labels.email}
          </a>
        )}
        {business.map_url && (
          <a
            className="menu-link-button"
            href={business.map_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {labels.directions}
          </a>
        )}
      </nav>
      <dl>
        {business.company_address && (
          <div>
            <dt>{labels.address}</dt>
            <dd className="public-preserve-lines">{business.company_address}</dd>
          </div>
        )}
        {!business.opening_hours.length && business.working_hours && (
          <div>
            <dt>{labels.hours}</dt>
            <dd className="public-preserve-lines">{business.working_hours}</dd>
          </div>
        )}
        {business.opening_hours
          .slice()
          .sort((a, b) => a.day - b.day)
          .map((day) => (
            <div key={day.day}>
              <dt>{labels.weekdays[day.day]}</dt>
              <dd>{customerHours(day, labels)} </dd>
            </div>
          ))}
        {business.special_closures
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((day) => (
            <div key={day.date}>
              <dt>
                <time dateTime={day.date}>{day.date}</time>
              </dt>
              <dd>
                {labels.closed}
                {day.reason ? ` · ${day.reason}` : ''}
              </dd>
            </div>
          ))}
      </dl>
      {business.social_links.length > 0 && (
        <nav aria-label={labels.links}>
          <ul>
            {business.social_links.map((link, index) => (
              <li
                key={`${link.platform === 'İnternet adresi' ? labels.website : link.platform === 'Diğer' ? labels.other : link.platform}-${index}`}
              >
                <a href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.platform === 'İnternet adresi'
                    ? labels.website
                    : link.platform === 'Diğer'
                      ? labels.other
                      : link.platform}
                  <span className="public-sr-only"> {labels.newTab}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </footer>
  );
}
