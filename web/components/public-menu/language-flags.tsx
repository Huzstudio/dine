import { CUSTOMER_LABELS } from '@/lib/menu/customer-experience';
import { Button } from '@/components/ui/button';
import { LANGUAGES, type MenuExperience } from '@/lib/menu/experience';

type Language = MenuExperience['default_language'];

function Flag({ language }: { language: Language }) {
  return (
    <svg viewBox="0 0 52 36" aria-hidden="true" focusable="false">
      {language === 'tr' ? (
        <>
          <path fill="#e30a17" d="M0 0h52v36H0z" />
          <circle cx="22" cy="18" r="9" fill="#fff" />
          <circle cx="25" cy="18" r="7.2" fill="#e30a17" />
          <path fill="#fff" d="M31.5 18l8.1-2.6-5 6.8v-8.4l5 6.8z" />
        </>
      ) : language === 'en' ? (
        <>
          <path fill="#012169" d="M0 0h52v36H0z" />
          <path stroke="#fff" strokeWidth="8" d="M0 0l52 36M52 0L0 36" />
          <path stroke="#c8102e" strokeWidth="4.8" d="M0 0l52 36M52 0L0 36" />
          <path stroke="#fff" strokeWidth="12" d="M26 0v36M0 18h52" />
          <path stroke="#c8102e" strokeWidth="7.2" d="M26 0v36M0 18h52" />
        </>
      ) : language === 'de' ? (
        <>
          <path fill="#000" d="M0 0h52v12H0z" />
          <path fill="#d00" d="M0 12h52v12H0z" />
          <path fill="#ffce00" d="M0 24h52v12H0z" />
        </>
      ) : (
        <>
          <path fill="#006c35" d="M0 0h52v36H0z" />
          <text x="26" y="18" textAnchor="middle" fill="#fff" fontSize="6" lang="ar">
            لا إله إلا الله محمد رسول الله
          </text>
          <path stroke="#fff" strokeWidth="1.5" d="M12 25h28m-3-2v3" />
        </>
      )}
    </svg>
  );
}

export function LanguageFlags({
  languages,
  activeLanguage,
  onChange,
}: {
  languages: Language[];
  activeLanguage: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div
      className="bahce-language-flags"
      role="group"
      aria-label={CUSTOMER_LABELS[activeLanguage].language}
    >
      {LANGUAGES.filter((item) => languages.includes(item.value)).map((item) => (
        <Button
          key={item.value}
          variant="light"
          iconOnly
          className="bahce-language-button"
          aria-label={item.label}
          title={item.label}
          aria-pressed={item.value === activeLanguage}
          onClick={() => onChange(item.value)}
        >
          <Flag language={item.value} />
        </Button>
      ))}
    </div>
  );
}
