'use client';
import {
  createContext,
  useCallback,
  useEffect,
  type RefObject,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from '@/components/navigation/link';
import { useTranslations } from '@/components/i18n/provider';
import { Button } from './button';
import { Toast } from './toast';

type Notify = (message: string, error?: boolean) => void;
const ToastContext = createContext<Notify | null>(null);
const ToastLayerContext = createContext<((element: HTMLElement) => () => void) | null>(null);

/** Dialogs register a toast host inside their modal subtree to preserve native interactivity. */
export function useToastLayer(open: boolean, ref: RefObject<HTMLElement | null>) {
  const register = useContext(ToastLayerContext);
  useEffect(() => {
    if (open && ref.current && register) return register(ref.current);
  }, [open, ref, register]);
}

// Local design preview only; production never reads this flag.
function subscribePreview(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}
function previewEnabled() {
  return (
    process.env.NODE_ENV === 'development' &&
    window.location.pathname === '/dine/dashboard' &&
    new URLSearchParams(window.location.search).get('toastPreview') === '1'
  );
}

/** One application host. Callers supply content; presentation and behavior stay here. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [layers, setLayers] = useState<HTMLElement[]>([]);
  const registerLayer = useCallback((element: HTMLElement) => {
    setLayers((current) => [...current.filter((item) => item !== element), element]);
    return () => setLayers((current) => current.filter((item) => item !== element));
  }, []);
  const t = useTranslations();
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; error: boolean; id: number } | null>(null);
  const sequence = useRef(0);
  const preview = useSyncExternalStore(subscribePreview, previewEnabled, () => false);
  const [previewDismissed, setPreviewDismissed] = useState(false);
  const notify = useCallback<Notify>((text, error = false) => {
    setPreviewDismissed(true);
    setMessage({ text, error, id: ++sequence.current });
  }, []);
  const previewVisible = preview && !previewDismissed && !message;
  const visibleMessage =
    message ?? (previewVisible ? { text: 'Menü kaydedildi.', error: false, id: 0 } : null);
  return (
    <ToastContext.Provider value={notify}>
      <ToastLayerContext.Provider value={registerLayer}>
        {children}
        {visibleMessage &&
          createPortal(
            <Toast
              topLayer
              key={visibleMessage.id}
              title={visibleMessage.error ? t('İşlem tamamlanamadı') : t('İşlem başarılı')}
              description={t(visibleMessage.text)}
              variant={visibleMessage.error ? 'error' : 'success'}
              autoDismiss={!previewVisible}
              onDismiss={() => {
                setMessage(null);
                setPreviewDismissed(true);
              }}
              action={
                visibleMessage.error ? (
                  <Button variant="light" size="small" onClick={() => router.refresh()}>
                    {t('Sayfayı yenile')}
                  </Button>
                ) : undefined
              }
            />,
            layers.at(-1) ?? document.body,
          )}
      </ToastLayerContext.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast requires ToastProvider');
  return notify;
}
