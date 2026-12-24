import localFont from 'next/font/local';
export const manrope = localFont({
  src: [{ path: './fonts/manrope/Manrope-Variable.ttf', weight: '200 800', style: 'normal' }],
  variable: '--font-manrope',
  display: 'swap',
});
