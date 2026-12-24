import Link from '@/components/navigation/link';
import { Icon, Text, type IconName } from '@/components/ui';
import { componentClasses } from '@/components/ui/component-classes';
import styles from './settings-link.module.css';

/** The existing settings navigation surface, shared by settings and operations. */
export function SettingsLink({
  href,
  title,
  description,
  icon,
  tone = 'blue',
  iconClassName,
}: {
  href: string;
  title: string;
  description: string;
  icon: IconName;
  tone?: 'blue' | 'purple';
  iconClassName?: string;
}) {
  return (
    <Link href={href} className={componentClasses(styles, `settings-link settings-link--${tone}`)}>
      <span className={componentClasses(styles, 'settings-link-icon')}>
        <Icon name={icon} size={28} className={iconClassName} />
      </span>
      <span>
        <Text as="h2" variant="h6" tone="bold">
          {title}
        </Text>
        <Text as="p" variant="p">
          {description}
        </Text>
      </span>
      <Icon name="Arrows-chevron_chevron-right_Outlined" size={24} />
    </Link>
  );
}

/** Settings row action with native form submission and the same navigation surface. */
export function SettingsAction({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: IconName;
}) {
  return (
    <button type="submit" className={componentClasses(styles, 'settings-link settings-link--blue')}>
      <span className={componentClasses(styles, 'settings-link-icon')}>
        <Icon name={icon} size={28} />
      </span>
      <span>
        <Text as="span" variant="h6" tone="bold">
          {title}
        </Text>
        <Text as="span" variant="p" className={styles['settings-link-description']}>
          {description}
        </Text>
      </span>
      <Icon name="Arrows-chevron_chevron-right_Outlined" size={24} />
    </button>
  );
}
