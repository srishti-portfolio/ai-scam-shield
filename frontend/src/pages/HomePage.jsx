import { useEffect, useRef, useState } from 'react';
import { analysisApi } from '../api/services.js';
import { AnalysisReport } from '../components/AnalysisReport.jsx';
import { CheckTypePicker } from '../components/CheckTypePicker.jsx';
import { ContentInput } from '../components/ContentInput.jsx';
import { CyberBackdrop } from '../components/Decorations.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { SearchIcon } from '../components/icons.jsx';
import { ReportSkeleton } from '../components/Skeleton.jsx';
import { CHECK_TYPES } from '../constants.js';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { getFirstName } from '../utils/format.js';

const IDLE = { status: 'idle', entry: null, error: null };

export default function HomePage() {
  useDocumentTitle('Home');
  const { user } = useAuth();
  const [kind, setKind] = useState(CHECK_TYPES[0].id);
  const [content, setContent] = useState('');
  const [inputError, setInputError] = useState(null);
  const [scan, setScan] = useState(IDLE);
  const inputRef = useRef(null);
  const resultHeadingRef = useRef(null);
  const checkType = CHECK_TYPES.find((type) => type.id === kind);

  useEffect(() => {
    if (scan.status === 'done') resultHeadingRef.current?.focus();
  }, [scan.status]);

  function selectKind(nextKind) {
    setKind(nextKind);
    setContent('');
    setInputError(null);
    setScan(IDLE);
  }

  function updateContent(value) {
    setContent(value);
    setInputError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setInputError(`Add the ${checkType.inputLabel.toLowerCase()} you want to check.`);
      inputRef.current?.focus();
      return;
    }

    setScan({ ...IDLE, status: 'loading' });
    try {
      setScan({
        ...IDLE,
        status: 'done',
        entry: await analysisApi.analyze({ kind, content: trimmed }),
      });
    } catch (error) {
      setScan({ ...IDLE, status: 'error', error: error.message });
    }
  }

  const isLoading = scan.status === 'loading';

  return (
    <div className="page page--home">
      <CyberBackdrop />
      <header className="page-header">
        <p className="eyebrow">Your scam check-up</p>
        <h1>Welcome, {getFirstName(user.name)}!</h1>
        <p className="page-header__lead">
          Not sure about an email, link, website or message? Paste it below. We will detect the
          threat, explain the warning signs, and tell you exactly what to do next.
        </p>
      </header>

      <form className="card scan-form" onSubmit={handleSubmit} noValidate aria-busy={isLoading}>
        <CheckTypePicker value={kind} onChange={selectKind} />
        <ContentInput
          checkType={checkType}
          value={content}
          onChange={updateContent}
          error={inputError}
          onError={setInputError}
          inputRef={inputRef}
        />
        <button type="submit" className="button button--primary" disabled={isLoading}>
          <SearchIcon size={18} />
          {isLoading ? 'Analysing…' : 'Analyse now'}
        </button>
      </form>

      <section className="results" aria-labelledby="results-heading" aria-live="polite">
        <h2
          id="results-heading"
          ref={resultHeadingRef}
          tabIndex={-1}
          className={scan.status === 'done' ? '' : 'visually-hidden'}
        >
          Your result
        </h2>
        {isLoading && <ReportSkeleton />}
        {scan.status === 'error' && <FormAlert message={scan.error} />}
        {scan.status === 'done' && <AnalysisReport report={scan.entry.result} />}
      </section>
    </div>
  );
}
