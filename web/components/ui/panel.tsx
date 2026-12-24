import type { ComponentPropsWithRef } from 'react';
import styles from './panel.module.css';

export function Panel({ className = '', ...props }: ComponentPropsWithRef<'section'>) {
  return <section {...props} className={`menu-panel ${styles.panel} ${className}`} />;
}

export function Card({ className = '', ...props }: ComponentPropsWithRef<'section'>) {
  return <section {...props} className={`menu-card ${styles.card} ${className}`} />;
}
