const BURGUNDY = '#722F37';
const BURGUNDY_DARK = '#561F27';
const CREAM = '#E8DCC6';
const LATTE = '#B7A89A';

/**
 * A person working on a laptop protected by a shield, with security symbols
 * floating around them. Drawn in the app's burgundy palette.
 */
export function LaptopIllustration({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 290"
      role="img"
      aria-labelledby="laptop-illustration-title"
      focusable="false"
    >
      <title id="laptop-illustration-title">
        A person working safely on a laptop protected by a shield
      </title>

      <circle cx="180" cy="150" r="122" fill={LATTE} opacity="0.35" />

      {/* Person */}
      <path d="M150 112h60v22h-60z" fill={BURGUNDY_DARK} />
      <circle cx="180" cy="92" r="31" fill={BURGUNDY} />
      <path
        d="M149 88c0-20 14-32 31-32 18 0 32 12 32 30-10-9-22-13-36-12-10 1-19 6-27 14Z"
        fill={BURGUNDY_DARK}
      />
      <path d="M112 214c0-44 28-76 68-76s68 32 68 76Z" fill={BURGUNDY} />
      <path d="M168 138h24l-12 16Z" fill={CREAM} opacity="0.85" />

      {/* Laptop */}
      <rect
        x="104"
        y="160"
        width="152"
        height="96"
        rx="10"
        fill={CREAM}
        stroke={BURGUNDY}
        strokeWidth="4"
      />
      <path d="M180 184 163 191v12c0 10 7 18 17 21 10-3 17-11 17-21v-12Z" fill={BURGUNDY} />
      <path
        d="m173 204 5 5 9-10"
        fill="none"
        stroke={CREAM}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M84 256h192l16 14H68Z" fill={BURGUNDY} />
      <path d="M40 270h280" stroke={BURGUNDY} strokeWidth="3" strokeLinecap="round" />

      {/* Coffee mug */}
      <path d="M292 238h22v26a6 6 0 0 1-6 6h-10a6 6 0 0 1-6-6Z" fill={BURGUNDY} />
      <path d="M314 244h5a6 6 0 0 1 0 12h-5" fill="none" stroke={BURGUNDY} strokeWidth="3.5" />
      <path
        d="M298 230c0-5 4-5 4-10M307 230c0-5 4-5 4-10"
        fill="none"
        stroke={BURGUNDY}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Floating security symbols */}
      <g fill="none" stroke={BURGUNDY} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="46" y="80" width="30" height="24" rx="4" />
        <path d="M52 80v-7a9 9 0 0 1 18 0v7M61 89v6" />
        <rect x="276" y="62" width="40" height="28" rx="4" />
        <path d="m277 64 19 14 19-14" />
        <circle cx="318" cy="60" r="9" fill={BURGUNDY} stroke="none" />
        <path d="M318 55v5M318 64h.01" stroke={CREAM} strokeWidth="2.4" />
        <path d="M70 160c-14-4-24-16-24-30" strokeDasharray="2 7" opacity="0.7" />
        <path d="M290 160c14-6 22-18 22-34" strokeDasharray="2 7" opacity="0.7" />
        <circle cx="62" cy="196" r="10" />
        <path d="m69 203 12 12M76 210l4-4" />
      </g>
      <path d="M248 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill={BURGUNDY} opacity="0.75" />
      <path d="M104 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill={BURGUNDY} opacity="0.6" />
    </svg>
  );
}
