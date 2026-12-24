'use client';

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { Button } from '@/components/ui';
import { useTranslations } from '@/components/i18n/provider';

const DomainDialogContext = createContext<[boolean, Dispatch<SetStateAction<boolean>>] | null>(
  null,
);

export function DomainDialogProvider({ children }: { children: ReactNode }) {
  const state = useState(false);
  return <DomainDialogContext.Provider value={state}>{children}</DomainDialogContext.Provider>;
}

export function useDomainDialogState() {
  return useContext(DomainDialogContext);
}

export function DomainDialogTrigger() {
  const state = useDomainDialogState();
  const t = useTranslations();
  if (!state) throw new Error('DomainDialogTrigger requires DomainDialogProvider');
  return (
    <Button variant="primary" aria-haspopup="dialog" onClick={() => state[1](true)}>
      {t('Kendi domaininizi bağlayın')}
    </Button>
  );
}
