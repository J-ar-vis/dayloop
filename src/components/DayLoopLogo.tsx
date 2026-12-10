export function DayLoopLogo({ size = 28 }: { size?: number }) {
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
      <path
        d="M20 32c0-5.5 4.2-9 9-9 5.5 0 8.5 9 14 9 4.8 0 8-3.5 8-9s-3.2-9-8-9c-5.5 0-8.5 9-14 9-4.8 0-9-3.5-9-9z"
        transform="translate(-3 9)"
        stroke="#34d399"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
