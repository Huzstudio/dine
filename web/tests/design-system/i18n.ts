// Isolated fixture copy stays unchanged; locale-dependent formatting uses Turkish.
export const useTranslations = () =>
  Object.assign((value: string) => value, { locale: 'tr' as const });
export const LanguagePicker = () => null;
