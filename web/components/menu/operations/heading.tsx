import type { ReactNode } from 'react';
import { Text } from '@/components/ui';
export function OperationHeading({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`menus-list-heading ${className ?? ''}`}>
      <div className="operation-heading-copy">
        <Text as="h1" variant="h5" tone="bold">
          {title}
        </Text>
        <Text as="p" variant="p">
          {description}
        </Text>
      </div>
      {actions}
    </header>
  );
}
