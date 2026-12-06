import {
  BugIcon,
  ChipIcon,
  FingerprintIcon,
  GlobeIcon,
  KeyIcon,
  LinkIcon,
  LockIcon,
  MailIcon,
  ShieldIcon,
  WifiIcon,
} from './icons.jsx';

/** Cyber-security motifs used as decoration across the app. */
const CYBER_MOTIFS = Object.freeze([
  ShieldIcon,
  LockIcon,
  KeyIcon,
  FingerprintIcon,
  MailIcon,
  GlobeIcon,
  BugIcon,
  WifiIcon,
  ChipIcon,
  LinkIcon,
]);

/** Hand-placed positions so the backdrop looks composed, not random. */
const BACKDROP_LAYOUT = [
  { top: '5%', left: '76%', size: 34, rotate: -12 },
  { top: '14%', left: '88%', size: 30, rotate: 10 },
  { top: '33%', left: '94%', size: 26, rotate: -6 },
  { top: '46%', left: '2%', size: 28, rotate: 8 },
  { top: '62%', left: '91%', size: 34, rotate: -14 },
  { top: '74%', left: '6%', size: 30, rotate: 14 },
  { top: '88%', left: '84%', size: 26, rotate: 4 },
  { top: '92%', left: '22%', size: 24, rotate: -8 },
  { top: '24%', left: '10%', size: 22, rotate: 18 },
  { top: '52%', left: '82%', size: 22, rotate: -18 },
];

/**
 * Small burgundy cyber-security pictures scattered behind the Home page.
 * Purely decorative, so hidden from assistive technology.
 */
export function CyberBackdrop() {
  return (
    <div className="cyber-backdrop" aria-hidden="true" data-testid="cyber-backdrop">
      {BACKDROP_LAYOUT.map(({ top, left, size, rotate }, index) => {
        const Motif = CYBER_MOTIFS[index % CYBER_MOTIFS.length];
        return (
          <span
            key={`${top}-${left}`}
            className="cyber-backdrop__item"
            style={{ top, left, transform: `rotate(${rotate}deg)` }}
          >
            <Motif size={size} />
          </span>
        );
      })}
    </div>
  );
}

/**
 * A band of small cyber-security pictures, placed at the top or bottom of a page.
 *
 * @param {{ placement?: 'top' | 'bottom', count?: number }} props
 */
export function CyberStrip({ placement = 'top', count = 7 }) {
  const motifs = Array.from(
    { length: count },
    (_, index) => CYBER_MOTIFS[(index * 3) % CYBER_MOTIFS.length],
  );
  return (
    <div
      className={`cyber-strip cyber-strip--${placement}`}
      aria-hidden="true"
      data-testid="cyber-strip"
    >
      {motifs.map((Motif, index) => (
        <span key={index} className="cyber-strip__item">
          <Motif size={index % 2 === 0 ? 26 : 20} />
        </span>
      ))}
    </div>
  );
}
