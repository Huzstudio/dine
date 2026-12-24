'use client';
import { useEffect, useRef } from 'react';
import { useToast } from './toast-provider';

/** Form outcomes share the application toast host; no inline message is rendered. */
export function FormFeedback({
  message,
  error = false,
  event,
}: {
  message?: string | null;
  error?: boolean;
  event?: unknown;
}) {
  const notify = useToast();
  const last = useRef<{ message: string; error: boolean; event: unknown } | null>(null);
  useEffect(() => {
    if (!message) {
      last.current = null;
      return;
    }
    if (
      last.current?.message === message &&
      last.current.error === error &&
      last.current.event === event
    )
      return;
    last.current = { message, error, event };
    notify(message, error);
  }, [message, error, event, notify]);
  return null;
}
