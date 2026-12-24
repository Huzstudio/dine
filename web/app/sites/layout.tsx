import '@/styles/customer.css';
import type { Viewport } from 'next';
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export { default, generateMetadata } from '@/components/application-document';
