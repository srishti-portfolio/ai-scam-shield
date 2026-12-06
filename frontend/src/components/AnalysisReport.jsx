import { useId } from 'react';
import { RISK_LEVELS, THREAT_LABELS } from '../constants.js';
import { describeSources } from '../utils/report.js';
import { CopyButton } from './CopyButton.jsx';
import { AlertIcon, BulbIcon, CheckIcon, HeartIcon, SearchIcon, ShieldIcon } from './icons.jsx';

const LEVEL_ICONS = { safe: CheckIcon, suspicious: AlertIcon, dangerous: AlertIcon };

function RiskMeter({ score, level }) {
  return (
    <div
      className={`risk-meter risk-meter--${level}`}
      role="meter"
      aria-label="Risk score"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
      aria-valuetext={`${score} out of 100, ${RISK_LEVELS[level].label}`}
    >
      <span className="risk-meter__fill" style={{ width: `${score}%` }} />
    </div>
  );
}

function Section({ index, title, Icon, Heading, className = '', children }) {
  const headingId = useId();
  return (
    <section className={`report-section ${className}`.trim()} aria-labelledby={headingId}>
      <div className="report-section__head">
        <span className="report-section__index" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
        <Icon size={20} />
        <Heading id={headingId}>{title}</Heading>
      </div>
      {children}
    </section>
  );
}

/**
 * The four-part result: detect the threat, explain it clearly, prevent the
 * scam, and empower the user to help others.
 *
 * @param {{ report: object, headingLevel?: 2 | 3 | 4 }} props
 */
export function AnalysisReport({ report, headingLevel = 3 }) {
  const { detect, explain, prevent, empower, sources } = report;
  const Heading = `h${headingLevel}`;
  const LevelIcon = LEVEL_ICONS[detect.level];

  return (
    <div className="report">
      <Section
        index={1}
        title="Detect threat"
        Icon={SearchIcon}
        Heading={Heading}
        className={`report-detect is-${detect.level}`}
      >
        <div className="verdict">
          <span className={`verdict__badge verdict__badge--${detect.level}`}>
            <LevelIcon size={18} />
            {RISK_LEVELS[detect.level].label}
          </span>
          <RiskMeter score={detect.score} level={detect.level} />
          <span className="verdict__score">{detect.score}/100</span>
        </div>
        <p className="verdict__summary">{detect.summary}</p>
        <p className="verdict__type">
          Threat type: <strong>{THREAT_LABELS[detect.threatType] ?? detect.threatType}</strong>
        </p>
      </Section>

      <Section index={2} title="Explain clearly" Icon={BulbIcon} Heading={Heading}>
        {explain.redFlags.length === 0 ? (
          <p>No red flags were found.</p>
        ) : (
          <ul className="red-flags">
            {explain.redFlags.map((flag) => (
              <li key={flag.title} className="red-flag">
                <strong className="red-flag__title">{flag.title}</strong>
                {flag.evidence && (
                  <blockquote className="red-flag__evidence">
                    <span className="visually-hidden">Evidence: </span>
                    {flag.evidence}
                  </blockquote>
                )}
                <p className="red-flag__explanation">{flag.explanation}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section index={3} title="Prevent scams" Icon={ShieldIcon} Heading={Heading}>
        <ol className="prevent-steps">
          {prevent.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Section>

      <Section
        index={4}
        title="Empower everyone"
        Icon={HeartIcon}
        Heading={Heading}
        className="report-empower"
      >
        <p className="empower-tip">{empower.tip}</p>
        <CopyButton text={empower.tip} label="Copy tip to share" />
      </Section>

      <p className="report__sources">{describeSources(sources)}</p>
    </div>
  );
}
