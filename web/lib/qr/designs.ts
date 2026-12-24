export const QR_DESIGNS = [
  { id: 'default', name: 'Klasik QR', description: 'Sade QR kodu ve mevcut baskı seçenekleri.' },
  {
    id: 'scan',
    name: 'Scan Me',
    description: 'Renkli dokular, kavisli başlık ve yuvarlak QR alanı.',
  },
  {
    id: 'thanks',
    name: 'Thank You',
    description: 'Sarı zemin ve mor alt bantla güçlü bir karşılama.',
  },
  {
    id: 'member',
    name: 'Scan Here',
    description: 'Lavanta zemin üzerinde sade, yuvarlatılmış kart.',
  },
  {
    id: 'feedback',
    name: 'Feedback',
    description: 'Turkuaz zemin ve geometrik şekillerle geri bildirim kartı.',
  },
  {
    id: 'opinion',
    name: 'Your Opinion',
    description: 'Renkli soyut dokular üzerinde büyük QR alanı.',
  },
  {
    id: 'navigate',
    name: 'Scan to Navigate',
    description: 'Mavi dokulu zemin ve canlı sarı başlıklarla menünüze yönlendirin.',
  },
] as const;
export type QrDesign = (typeof QR_DESIGNS)[number]['id'];
export const QR_DESIGN_IDS = QR_DESIGNS.map((design) => design.id) as [QrDesign, ...QrDesign[]];
export function canUseQrDesign(design: QrDesign, paid: boolean) {
  return design === 'default' || paid;
}
export function qrDesign(value: unknown): QrDesign {
  return QR_DESIGNS.find((design) => design.id === value)?.id ?? 'default';
}
export const QR_COPY_FIELDS = [
  ['heading', 'Başlık', 64],
  ['description', 'Açıklama', 320],
  ['brand', 'Üst marka yazısı', 100],
  ['footer', 'Alt bağlantı / metin', 100],
  ['note', 'Yardım / alt açıklama', 160],
  ['callout', 'QR altındaki yazı', 160],
] as const;
export function designCopy(design: QrDesign, company: string) {
  if (design === 'feedback')
    return {
      heading: 'THANK YOU',
      description: 'Scan the QR Code below to\nleave your feedback',
      callout: 'We’d love to hear from you!',
      brand: '',
      footer: '',
      note: '',
    };
  if (design === 'opinion')
    return {
      heading: 'Give us your opinion',
      footer: '@huzstudio.com',
      description: '',
      callout: '',
      brand: '',
      note: '',
    };
  if (design === 'navigate')
    return {
      heading: 'SCAN TO\nNAVIGATE',
      description: 'Scan the code for our menu',
      callout: 'FIND YOUR FOOD',
      footer: 'Huzstudio Welcome Hub',
      brand: company,
      note: '',
    };
  if (design === 'scan')
    return {
      heading: 'SCAN ME!',
      description:
        'SIMPLY SCAN\nTHE QR CODE WITH YOUR\nSMARTPHONE’S CAMERA, TAP\nTHE LINK, CONFIRM YOUR\nDETAILS, AND YOU’RE ALL\nCHECKED IN.',
      brand: '',
      footer: 'www.huzstudio.com',
      note: 'NEED HELP CHECKING IN? OUR\nSTAFF IS READY TO ASSIST!',
      callout: '',
    };
  if (design === 'thanks')
    return {
      heading: 'Thank You',
      description: 'Scan the QR Code to leave us a\nreview, so we can serve you\nbetter, always!',
      brand: '',
      footer: 'www.huzstudio.com',
      note: '',
      callout: '',
    };
  return {
    heading: 'SCAN\nHERE',
    description: 'TO BECOME A MEMBER',
    brand: company,
    footer: 'WWW.HUZSTUDIO.COM',
    note: 'NEED ANY HELP?',
    callout: 'UNLOCK SPECIAL REWARDS\nWHEN YOU SIGN IN',
  };
}
export function designFields(design: QrDesign) {
  return QR_COPY_FIELDS.filter(([key]) =>
    design === 'feedback'
      ? ['heading', 'description', 'callout'].includes(key)
      : design === 'opinion'
        ? ['heading', 'footer'].includes(key)
        : design === 'navigate'
          ? key !== 'note'
          : design === 'member' ||
            (design === 'scan'
              ? !['brand', 'callout'].includes(key)
              : ['heading', 'description', 'footer'].includes(key)),
  );
}
