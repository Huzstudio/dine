import { createElement, type HTMLAttributes } from 'react';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'label'
  | 'tiny'
  | 'heading'
  | 'default'
  | 'description'
  | 'caption';
export type TextTone = 'regular' | 'bold' | 'italic';
export type TextProps = HTMLAttributes<HTMLElement> & {
  variant?: TextVariant;
  tone?: TextTone;
  as?: 'span' | 'p' | 'div' | 'label' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  surface?: 'light' | 'dark';
  htmlFor?: string;
};

const elements = {
  display: 'h1',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
  p: 'p',
  label: 'span',
  tiny: 'span',
  heading: 'h2',
  default: 'span',
  description: 'p',
  caption: 'span',
} as const;

export function Text({
  variant = 'default',
  as,
  tone,
  surface,
  className = '',
  children,
  ...props
}: TextProps) {
  return createElement(
    as ?? elements[variant],
    {
      ...props,
      'data-ui-surface': surface,
      className: `ui-text ui-text--${variant} ui-text--${tone ?? (variant === 'heading' ? 'bold' : 'regular')} ${className}`,
    },
    children,
  );
}
