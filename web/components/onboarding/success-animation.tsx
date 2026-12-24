import { getTranslations } from '@/lib/i18n/server';
import type { CSSProperties } from 'react';
import { FinishSetup } from './finish-setup';
import { Text } from '@/components/ui';

const sparkles = [
  ['square', '#99d9fa', -78, -142],
  ['triangle', '#7fa6ff', 4, -163],
  ['line', '#ffada8', -30, -127],
  ['ring', '#52e8b3', 35, -122],
  ['star', '#ffd52e', 102, -132],
  ['cross', '#d579fa', 107, -80],
  ['ring', '#52e8b3', 150, -63],
  ['square', '#99d9fa', 138, -19],
  ['triangle', '#00d5ef', 173, 20],
  ['line', '#f8a7f1', 150, 86],
  ['star', '#00d5ef', 111, 97],
  ['triangle', '#7fa6ff', 62, 122],
  ['cross', '#ffc66b', 100, 145],
  ['line', '#ffada8', 16, 166],
  ['ring', '#ffaedb', -17, 142],
  ['square', '#99d9fa', -70, 155],
  ['star', '#ffd52e', -92, 111],
  ['cross', '#d579fa', -137, 107],
  ['line', '#f8a7f1', -135, 59],
  ['star', '#00d5ef', -158, 24],
  ['triangle', '#00d5ef', -135, -26],
  ['ring', '#ffaedb', -148, -74],
  ['cross', '#ffc66b', -102, -90],
] as const;

function Sparkle({ shape }: { shape: (typeof sparkles)[number][0] }) {
  if (shape === 'ring') return <circle r={11} />;
  if (shape === 'square')
    return <rect x={-10} y={-10} width={20} height={20} transform="rotate(35)" />;
  if (shape === 'triangle') return <path d="M 0 -12 L 12 9 L -12 9 Z" transform="rotate(-12)" />;
  if (shape === 'line') return <path d="M -16 -3 L 16 3" />;
  if (shape === 'cross') return <path d="M -8 -8 L 8 8 M -8 8 L 8 -8" />;
  return <path d="M -17 0 H 17 M 0 -17 V 17 M -12 -12 L 12 12 M -12 12 L 12 -12" />;
}

export async function SuccessAnimation() {
  const t = await getTranslations();
  return (
    <div className="onboarding-success-animation">
      <svg viewBox="-100 -100 400 400" aria-hidden="true" focusable="false">
        <g transform="translate(100 100)">
          <g className="onboarding-success-orbit">
            {sparkles.map(([shape, color, x, y], index) => (
              <g
                key={index}
                fill="none"
                stroke={color}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <g
                  className="onboarding-success-sparkle"
                  style={
                    {
                      '--spark-x': `${x}px`,
                      '--spark-y': `${y}px`,
                      '--spark-turn': `${index % 2 ? 18 : -18}deg`,
                      animationDelay: `${180 + (index % 4) * 25}ms`,
                    } as CSSProperties
                  }
                >
                  <g
                    className="onboarding-success-wobble"
                    style={{ animationDuration: `${1800 + (index % 5) * 180}ms` }}
                  >
                    <Sparkle shape={shape} />
                  </g>
                </g>
              </g>
            ))}
          </g>
        </g>
        <circle className="onboarding-success-circle" cx="100" cy="100" r="90" fill="#1bc500" />
        <path
          className="onboarding-success-tick"
          d="M 53 102 L 87 136 L 148 75"
          fill="none"
          stroke="#ffffff"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1"
        />
      </svg>
      <Text as="h1" variant="heading" className="onboarding-success-title">
        {t('Artık hazırsınız!')}{' '}
      </Text>
      <FinishSetup />
    </div>
  );
}
