import type { OnboardingStep } from '@/lib/auth/onboarding-steps';
import type { OnboardingHeadingContent } from './onboarding-heading';

// Replace the temporary copy as each step's contents are defined.
export const onboardingStepContent: Record<OnboardingStep, OnboardingHeadingContent> = {
  1: {
    label: 'İşyeri bilgileri',
    title: 'Bize işyerinizden bahsedin',
    description: 'İşyeri bilgilerinizi paylaşarak dijital menünüzü oluşturmaya başlayın.',
  },
  2: {
    label: 'Sosyal medya ve bağlantılar',
    title: 'İşyerinizi tanıtın',
    description: 'Sosyal medya hesaplarınızı ve bağlantılarınızı ekleyin.',
  },
  3: {
    label: 'Görseller',
    title: 'İşyerinize bir görünüm kazandırın',
    description: 'Logonuzu ve kapak görselinizi ekleyin.',
  },
  4: {
    label: 'Alan adı',
    title: 'İşyerinizin adresini seçin',
    description: 'Subdomaininizi düzenleyin veya kendi domaininizi bağlayın.',
  },
  5: {
    label: '5. adım',
    title: 'Son adımı tamamlayın',
    description: 'Hesabınızın kurulumu bu adımla tamamlanacak.',
  },
};
