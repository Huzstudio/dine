'use client';
import { useRef, useState, useTransition } from 'react';
import { useToast } from '@/components/ui/toast-provider';
import type { MenuMutationAction, MenuMutationState } from '@/lib/menu/management';

export function useMenuMutation(action: MenuMutationAction, notifyErrors = false) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);
  const [state, setState] = useState<MenuMutationState>({});
  function submit(form: FormData, onSuccess?: (result: MenuMutationState) => void) {
    if (submitting.current) return;
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = await action({}, form);
        setState(result);
        if (result.success) {
          notify(result.success);
          onSuccess?.(result);
        } else if (result.error && (notifyErrors || result.error)) {
          // A refreshed record can remount its form. Keep conflicts/system errors
          // in the layout so they survive that remount; field errors stay inline.
          notify(result.error, true);
        }
      } catch {
        const error = 'İşlem tamamlanamadı. Bağlantınızı kontrol edip tekrar deneyin.';
        setState({ error });
        notify(error, true);
      } finally {
        submitting.current = false;
      }
    });
  }
  return { state, pending, submit };
}
export function FormError({ state }: { state: MenuMutationState }) {
  void state;
  // useMenuMutation sends outcomes to the application toast host.
  return null;
}
