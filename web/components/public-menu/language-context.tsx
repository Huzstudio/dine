'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { DEFAULT_EXPERIENCE, type MenuExperience } from '@/lib/menu/experience';
import { CUSTOMER_LABELS } from '@/lib/menu/customer-experience';
export type CustomerLanguage = keyof typeof CUSTOMER_LABELS;
const CustomerLanguageContext = createContext<{
  language: CustomerLanguage;
  setLanguage: (language: CustomerLanguage) => void;
} | null>(null);
export function CustomerLanguageProvider({
  experience = DEFAULT_EXPERIENCE,
  children,
}: {
  experience?: MenuExperience;
  children: ReactNode;
}) {
  const [language, setLanguage] = useState<CustomerLanguage>(experience.default_language);
  return (
    <CustomerLanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </CustomerLanguageContext.Provider>
  );
}
export function useCustomerLanguage() {
  return useContext(CustomerLanguageContext);
}
export function useCustomerLabels() {
  const context = useCustomerLanguage();
  return CUSTOMER_LABELS[context?.language ?? 'tr'];
}

export function MenuSkipLink() {
  const labels = useCustomerLabels();
  return (
    <a className="public-skip-link" href="#menu">
      {labels.skip}
    </a>
  );
}
