import type { LogoVariant } from '../lib/logo'

export function DayLoopLogo({
  variant = 'check-loop',
  size = 28,
}: {
  variant?: LogoVariant
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect
        width="64"
        height="64"
        rx="16"
        fill="#064e3b"
        fillOpacity="0.35"
        stroke="#10b981"
        strokeOpacity="0.45"
        strokeWidth="2"
      />

      {variant === 'check-loop' && (
        <>
          <circle
            cx="32"
            cy="32"
            r="18"
            stroke="#10b981"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="92 22"
          />
          <path
            d="M23 33l6 6 13-14"
            stroke="#34d399"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {variant === 'infinity' && (
        <path
          d="M20 32c0-5.5 4.2-9 9-9 5.5 0 8.5 9 14 9 4.8 0 8-3.5 8-9s-3.2-9-8-9c-5.5 0-8.5 9-14 9-4.8 0-9-3.5-9-9z"
          transform="translate(-3 9)"
          stroke="#34d399"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {variant === 'heatmap' && (
        <>
          <rect x="14" y="14" width="15" height="15" rx="4" fill="#065f46" />
          <rect x="35" y="14" width="15" height="15" rx="4" fill="#10b981" />
          <rect x="14" y="35" width="15" height="15" rx="4" fill="#34d399" />
          <rect x="35" y="35" width="15" height="15" rx="4" fill="#6ee7b7" />
        </>
      )}

      {variant === 'target-arc' && (
        <>
          <circle cx="32" cy="32" r="19" stroke="#1e293b" strokeWidth="5" />
          <path
            d="M32 13 A19 19 0 1 1 15.5 41.5"
            stroke="#10b981"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="6" fill="#34d399" />
        </>
      )}

      {variant === 'streak-bolt' && (
        <>
          <circle cx="32" cy="32" r="20" stroke="#10b981" strokeOpacity="0.4" strokeWidth="4" />
          <path d="M35 14L21 34h10l-3 16 15-21H33l2-15z" fill="#34d399" />
        </>
      )}
    </svg>
  )
}
