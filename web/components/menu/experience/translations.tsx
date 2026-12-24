'use client';

import { useState } from 'react';
import { useTranslations } from '@/components/i18n/provider';
import { Button, EmptyState, Icon, Input, Select, Text, Textarea } from '@/components/ui';
import { FormField } from '../form-field';
import { LANGUAGES, type MenuExperience } from '@/lib/menu/experience';
import styles from './translations.module.css';

export type TranslationEntity = {
  id: string;
  name: string;
  kind: string;
  description?: string;
  ingredients?: string;
  allergens?: string[];
};
type Field = 'name' | 'description' | 'ingredients' | 'allergens';
const fields: Field[] = ['name', 'description', 'ingredients', 'allergens'];
function source(entity: TranslationEntity, key: Field) {
  const text = entity[key];
  return Array.isArray(text) ? text.join(', ') : (text ?? '');
}
function progress(
  entity: TranslationEntity,
  value: MenuExperience,
  language: MenuExperience['default_language'],
) {
  const applicable = fields.filter((key) => source(entity, key).trim());
  const translated = applicable.filter((key) => {
    const text = value.translations[language]?.[entity.id]?.[key];
    return Array.isArray(text) ? text.some((item) => item.trim()) : text?.trim();
  });
  return { total: applicable.length, done: translated.length };
}

export function TranslationFields({
  value,
  onChange,
  entities,
}: {
  value: MenuExperience;
  onChange: (value: MenuExperience) => void;
  entities: TranslationEntity[];
}) {
  const t = useTranslations();
  const [language, setLanguage] = useState(value.languages[0]);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const lang = value.languages.includes(language) ? language : value.default_language;
  const languageName = LANGUAGES.find((item) => item.value === lang)?.label ?? lang;
  const defaultName = LANGUAGES.find((item) => item.value === value.default_language)?.label;
  const filtered = entities.filter((entity) => {
    const status = progress(entity, value, lang);
    return (
      `${entity.name} ${entity.kind}`
        .toLocaleLowerCase(t.locale)
        .includes(query.toLocaleLowerCase(t.locale)) &&
      (filter !== 'missing' || status.done < status.total)
    );
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 20));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * 20, current * 20);
  const selected = entities.find((entity) => entity.id === selectedId) ?? visible[0];
  const completed = entities.filter((entity) => {
    const status = progress(entity, value, lang);
    return status.total > 0 && status.total === status.done;
  }).length;
  const percent = entities.length ? Math.round((completed / entities.length) * 100) : 0;
  function change(id: string, key: Field, text: string) {
    setSelectedId(id);
    onChange({
      ...value,
      translations: {
        ...value.translations,
        [lang]: {
          ...value.translations[lang],
          [id]: {
            ...value.translations[lang]?.[id],
            [key]: key === 'allergens' ? text.split(',').map((item) => item.trim()) : text,
          },
        },
      },
    });
  }
  const labels: Record<Field, string> = {
    name: t('Ad'),
    description: t('Açıklama'),
    ingredients: t('İçerik'),
    allergens: t('Alerjenler'),
  };
  return (
    <section className={styles.workspace} aria-label={t('Çeviri çalışma alanı')}>
      <div className={styles.overview}>
        <div className={styles.languageBlock}>
          <span className={styles.languageIcon}>
            <Icon name="Interface_essential_World_Outlined" size={28} />
          </span>
          <FormField id="translation-language" label={t('Çeviri dili')}>
            <Select
              id="translation-language"
              aria-label={t('Çeviri dili')}
              value={lang}
              options={LANGUAGES.filter((item) => value.languages.includes(item.value))}
              onValueChange={(next) => {
                const choice = LANGUAGES.find((item) => item.value === next);
                if (choice) {
                  setLanguage(choice.value);
                  setPage(1);
                  setSelectedId(undefined);
                }
              }}
            />
          </FormField>
        </div>
        <div className={styles.completion}>
          <div className={styles.summaryLine}>
            <Text variant="label" tone="bold">
              {t('Çeviri durumu')}
            </Text>
            <Text variant="label" tone="bold">
              {new Intl.NumberFormat(t.locale, { style: 'percent' }).format(percent / 100)}
            </Text>
          </div>
          <progress
            className={styles.progress}
            max={entities.length || 1}
            value={completed}
            aria-label={t('Çeviri durumu')}
          />
          <Text as="p" variant="description">
            {completed} / {entities.length} {t('içerik tamamlandı')}
          </Text>
        </div>
      </div>
      <div className={styles.notice}>
        <Icon name="Interface_essential_Information-circle_Outlined" size={18} />
        <Text as="p" variant="description">
          {t('Boş bırakılan alanlarda varsayılan dildeki içerik gösterilir.')}
        </Text>
      </div>
      <div className={styles.workbench}>
        <aside className={styles.sidebar} aria-label={t('Çevrilecek içerikler')}>
          <div className={styles.listTools}>
            <div className={styles.summaryLine}>
              <Text as="h2" variant="p" tone="bold">
                {t('İçerikler')}
              </Text>
              <Text variant="description">{filtered.length}</Text>
            </div>
            <Input
              id="translation-search"
              type="search"
              placeholder={t('İçerik ara')}
              icon="Documents_Search-Document_Outlined"
              aria-label={t('Çevrilecek içerik ara')}
              value={query}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setPage(1);
                setSelectedId(undefined);
              }}
            />
            <Select
              aria-label={t('Çeviri filtresi')}
              value={filter}
              options={[
                { value: 'all', label: t('Tüm içerikler') },
                { value: 'missing', label: t('Eksik çeviriler') },
              ]}
              onValueChange={(next) => {
                setFilter(next);
                setPage(1);
                setSelectedId(undefined);
              }}
            />
          </div>
          <nav className={styles.contents} aria-label={t('İçerik seçimi')}>
            {visible.map((entity) => {
              const status = progress(entity, value, lang);
              const done = status.total > 0 && status.done === status.total;
              return (
                <a
                  key={entity.id}
                  href="#translation-editor"
                  className={styles.contentLink}
                  aria-current={selected?.id === entity.id ? 'true' : undefined}
                  onClick={() => setSelectedId(entity.id)}
                >
                  <span className={styles.entityCopy}>
                    <span className={styles.entityKind}>{entity.kind}</span>
                    <span className={styles.entityName}>{entity.name}</span>
                  </span>
                  <span
                    className={styles.entityStatus}
                    data-complete={done}
                    aria-label={done ? t('Tamamlandı') : t('Eksik çeviri')}
                  >
                    {done ? <Icon name="check" size={16} /> : `${status.done}/${status.total}`}
                  </span>
                </a>
              );
            })}
            {!visible.length && (
              <Text as="p" variant="description" className={styles.noResults}>
                {t('Çevrilecek içerik bulunamadı.')}
              </Text>
            )}
          </nav>
          {pages > 1 && (
            <div className={styles.pagination}>
              <Button
                variant="ghost"
                size="small"
                icon="Arrows-chevron_Arrow-Left_Outlined"
                iconOnly
                aria-label={t('Önceki çeviriler')}
                disabled={current === 1}
                onClick={() => {
                  setPage(current - 1);
                  setSelectedId(undefined);
                }}
              />
              <Text variant="tiny">
                {current} / {pages}
              </Text>
              <Button
                variant="ghost"
                size="small"
                icon="Arrows-chevron_Arrow-Right_Outlined"
                iconOnly
                aria-label={t('Sonraki çeviriler')}
                disabled={current === pages}
                onClick={() => {
                  setPage(current + 1);
                  setSelectedId(undefined);
                }}
              />
            </div>
          )}
        </aside>
        <section id="translation-editor" className={styles.editor} aria-label={t('Çeviri editörü')}>
          {selected ? (
            <>
              <header className={styles.editorHeader}>
                <div className={styles.editorIntro}>
                  <Text variant="description">{selected.kind}</Text>
                  <Text as="h2" variant="h6" tone="bold">
                    {selected.name}
                  </Text>
                </div>
                <span className={styles.languageTag}>{languageName}</span>
              </header>
              <div className={styles.columnLabels} aria-hidden="true">
                <Text variant="tiny" tone="bold">
                  {t('KAYNAK METİN')} · {defaultName}
                </Text>
                <Text variant="tiny" tone="bold">
                  {t('ÇEVİRİ')} · {languageName}
                </Text>
              </div>
              <div className={styles.fields} key={`${selected.id}-${lang}`}>
                {fields
                  .filter((key) => key === 'name' || key in selected)
                  .map((key) => {
                    const text = value.translations[lang]?.[selected.id]?.[key];
                    const translated = Array.isArray(text) ? text.join(', ') : (text ?? '');
                    const id = `${selected.id}-translation-${key}`;
                    return (
                      <div className={styles.fieldRow} key={key}>
                        <div className={styles.sourceField}>
                          <Text variant="label">{labels[key]}</Text>
                          <p className={styles.sourceText} dir="auto">
                            {source(selected, key) || t('İçerik eklenmemiş.')}
                          </p>
                        </div>
                        <FormField id={id} label={`${labels[key]} · ${languageName}`}>
                          {key === 'name' || key === 'allergens' ? (
                            <Input
                              id={id}
                              lang={lang}
                              dir="auto"
                              maxLength={key === 'name' ? 160 : 2430}
                              placeholder={t('Çeviriyi yazın…')}
                              value={translated}
                              onChange={(event) =>
                                change(selected.id, key, event.currentTarget.value)
                              }
                            />
                          ) : (
                            <Textarea
                              id={id}
                              lang={lang}
                              dir="auto"
                              rows={3}
                              maxLength={2048}
                              placeholder={t('Çeviriyi yazın…')}
                              value={translated}
                              onChange={(event) =>
                                change(selected.id, key, event.currentTarget.value)
                              }
                            />
                          )}
                          {key === 'allergens' && (
                            <Text as="p" variant="tiny">
                              {t('Virgülle ayırın.')}
                            </Text>
                          )}
                        </FormField>
                      </div>
                    );
                  })}
              </div>
              <footer className={styles.editorFooter}>
                <Text variant="description">{t('Çeviriler seçili dil için düzenlenir.')}</Text>
                <Button
                  variant="light"
                  size="small"
                  icon="Arrows-chevron_Arrow-Right_Outlined"
                  disabled={visible.indexOf(selected) === visible.length - 1 && current === pages}
                  onClick={() => {
                    const next = visible[visible.indexOf(selected) + 1];
                    if (next) setSelectedId(next.id);
                    else {
                      setPage(current + 1);
                      setSelectedId(undefined);
                    }
                  }}
                >
                  {t('Sonraki içerik')}
                </Button>
              </footer>
            </>
          ) : (
            <EmptyState compact>
              <Text as="h2" variant="h6">
                {t('Çevrilecek içerik bulunamadı.')}
              </Text>
              <Text as="p" variant="description">
                {t('Aramanızı veya çeviri filtresini değiştirin.')}
              </Text>
              <Button
                variant="light"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setPage(1);
                  setSelectedId(undefined);
                }}
              >
                {t('Filtreleri temizle')}
              </Button>
            </EmptyState>
          )}
        </section>
      </div>
    </section>
  );
}
