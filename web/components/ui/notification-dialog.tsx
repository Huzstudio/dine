'use client';

import styles from './dialog.module.css';
import { useId, useState, type ReactNode } from 'react';
import { Dialog } from './dialog';
import { Button } from './button';
import { Text } from './text';

export type NotificationDialogProps = {
  title: ReactNode;
  description: ReactNode;
  buttonLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function NotificationDialog({
  title,
  description,
  buttonLabel = 'Tamam',
  open,
  defaultOpen = false,
  onOpenChange,
}: NotificationDialogProps) {
  const id = useId();
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  function change(value: boolean) {
    if (open === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  }
  return (
    <Dialog
      appearance="notification"
      open={open ?? internalOpen}
      onOpenChange={change}
      className="notification-dialog"
      labelledBy={`${id}-title`}
      describedBy={`${id}-description`}
    >
      <Text
        variant="heading"
        as="h2"
        id={`${id}-title`}
        className={`notification-title ${styles.notificationTitle}`}
      >
        {title}
      </Text>
      <Text
        variant="description"
        id={`${id}-description`}
        className={`notification-description ${styles.notificationDescription}`}
      >
        {description}
      </Text>
      <Button
        className={`notification-button ${styles.notificationButton}`}
        fullWidth
        onClick={() => change(false)}
      >
        {buttonLabel}
      </Button>
    </Dialog>
  );
}
