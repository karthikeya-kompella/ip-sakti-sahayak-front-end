import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  getRegimes,
  loginUser,
  queryCompare,
  querySingle,
  registerUser,
} from './api';

const TOKEN_KEY = 'ip_sakti_token';
const USER_KEY = 'ip_sakti_user_email';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function getStoredEmail() {
  return localStorage.getItem(USER_KEY) || '';
}

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-shell">
      <div className="auth-panel glass-card">
        <div className="brand-block">
          <span className="brand-kicker">Ayurveda IP + Regulatory RAG</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {children}
        {footer}
      </div>
      <aside className="auth-aside glass-card">
        <div>
          <span className="brand-chip">IP-SAKTI Sahayak</span>
          <h2>Multilingual guidance with source-grounded answers</h2>
        </div>
        <ul className="feature-list">
          <li>Query one jurisdiction or compare multiple regulatory regimes</li>
          <li>Inspect source excerpts, document metadata, and original URLs</li>
          <li>Built for Ayurveda product IP, compliance, and regulatory workflows</li>
        </ul>
      </aside>
    </div>
  );
}

function AuthForm({ mode, onSubmit, loading, error }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const isRegister = mode === 'register';

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({ email, password });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>
        <span>Email</span>
        <input
          type="email"
          placeholder="advisor@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label>
        <span>Password</span>
        <input
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={6}
        />
      </label>
      {error ? <div className="status-banner error">{error}</div> : null}
      <button type="submit" className="primary-button" disabled={loading}>
        {loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
      </button>
      <p className="helper-text">
        {isRegister
          ? 'Create credentials first, then sign in to query protected RAG endpoints.'
          : 'Login uses OAuth2 form submission and stores your bearer token locally.'}
      </p>
    </form>
  );
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(credentials) {
    setLoading(true);
    setError('');

    try {
      const result = await loginUser(credentials);
      onLogin(result.access_token, credentials.email);
      navigate('/app');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to login.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to ask jurisdiction-specific questions about Ayurveda IP and regulatory pathways."
      footer={
        <p className="auth-switch">
          Need an account? <button onClick={() => navigate('/register')}>Register</button>
        </p>
      }
    >
      <AuthForm mode="login" onSubmit={handleLogin} loading={loading} error={error} />
    </AuthShell>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleRegister(credentials) {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await registerUser(credentials);
      setSuccess(`Account created for ${result.email}. You can sign in now.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Register an analyst account for cross-jurisdiction Ayurveda regulatory and IP research."
      footer={
        <p className="auth-switch">
          Already registered? <button onClick={() => navigate('/login')}>Login</button>
        </p>
      }
    >
      <AuthForm mode="register" onSubmit={handleRegister} loading={loading} error={error} />
      {success ? <div className="status-banner success">{success}</div> : null}
    </AuthShell>
  );
}

function MultiSelect({ regimes, selected, onChange, disabled }) {
  function toggle(code) {
    if (selected.includes(code)) {
      onChange(selected.filter((item) => item !== code));
      return;
    }
    onChange([...selected, code]);
  }

  return (
    <div className="regime-grid">
      {regimes.map((regime) => (
        <button
          key={regime.code}
          type="button"
          disabled={disabled}
          className={`regime-pill ${selected.includes(regime.code) ? 'active' : ''}`}
          onClick={() => toggle(regime.code)}
        >
          <span className="regime-label">{regime.label}</span>
          <span className="regime-meta">{regime.code} · {regime.language}</span>
        </button>
      ))}
    </div>
  );
}

function CitationCard({ citation }) {
  return (
    <article className="citation-card">
      <div className="citation-meta-row">
        <span className="citation-badge">{citation.doc_type || 'Document'}</span>
        <span>{citation.language || '—'}</span>
      </div>
      <h4>{citation.title || 'Untitled source'}</h4>
      <p className="citation-chunk">{citation.chunk_text}</p>
      {citation.source_url ? (
        <a href={citation.source_url} target="_blank" rel="noreferrer" className="source-link">
          Open source ↗
        </a>
      ) : null}
    </article>
  );
}

function SingleResultView({ result }) {
  if (!result) {
    return (
      <section className="empty-state glass-card">
        <h3>No answer yet</h3>
        <p>Submit a question to view the generated answer and its supporting citations.</p>
      </section>
    );
  }

  return (
    <div className="result-layout">
      <section className="answer-card glass-card">
        <div className="section-header">
          <div>
            <span className="section-kicker">AI Answer</span>
            <h3>{result.regime}</h3>
          </div>
        </div>
        <div className="answer-text">{result.answer}</div>
      </section>

      <aside className="citations-panel glass-card">
        <div className="section-header">
          <div>
            <span className="section-kicker">Citations</span>
            <h3>{result.citations?.length || 0} supporting excerpts</h3>
          </div>
        </div>
        <div className="citation-list">
          {result.citations?.length ? (
            result.citations.map((citation, index) => (
              <CitationCard key={`${citation.title}-${index}`} citation={citation} />
            ))
          ) : (
            <p className="muted-text">No citations were returned by the backend.</p>
          )}
        </div>
      </aside>
    </div>
  );
}

function CompareResultView({ result }) {
  if (!result) {
    return (
      <section className="empty-state glass-card">
        <h3>Compare regimes side by side</h3>
        <p>Select multiple regimes, enable compare mode, and submit a question.</p>
      </section>
    );
  }

  return (
    <div className="compare-layout">
      <section className="synthesis-card glass-card">
        <div className="section-header">
          <div>
            <span className="section-kicker">Synthesis</span>
            <h3>Cross-jurisdiction summary</h3>
          </div>
        </div>
        <div className="answer-text">{result.synthesis}</div>
      </section>

      <div className="compare-grid">
        {result.per_regime_answers?.map((item) => (
          <section className="compare-card glass-card" key={item.regime}>
            <div className="section-header compact">
              <div>
                <span className="section-kicker">Regime</span>
                <h3>{item.regime}</h3>
              </div>
            </div>
            <div className="answer-text compare-answer">{item.answer}</div>
            <div className="mini-citations">
              <h4>Supporting citations</h4>
              {item.citations?.length ? (
                item.citations.map((citation, index) => (
                  <CitationCard key={`${item.regime}-${citation.title}-${index}`} citation={citation} />
                ))
              ) : (
                <p className="muted-text">No citations returned for this regime.</p>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function Workspace({ token, userEmail, onLogout }) {
  const navigate = useNavigate();
  const [regimes, setRegimes] = useState([]);
  const [loadingRegimes, setLoadingRegimes] = useState(true);
  const [mode, setMode] = useState('single');
  const [selectedRegimes, setSelectedRegimes] = useState([]);
  const [question, setQuestion] = useState('');
  const [topK, setTopK] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [singleResult, setSingleResult] = useState(null);
  const [compareResult, setCompareResult] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadRegimes() {
      setLoadingRegimes(true);
      setError('');

      try {
        const data = await getRegimes(token);
        if (!active) return;
        setRegimes(data);
        if (data.length && selectedRegimes.length === 0) {
          setSelectedRegimes([data[0].code]);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          onLogout();
          navigate('/login');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Unable to load jurisdictions.');
      } finally {
        if (active) setLoadingRegimes(false);
      }
    }

    loadRegimes();

    return () => {
      active = false;
    };
  }, [navigate, onLogout, selectedRegimes.length, token]);

  useEffect(() => {
    if (mode === 'single' && selectedRegimes.length > 1) {
      setSelectedRegimes((current) => current.slice(0, 1));
    }
  }, [mode, selectedRegimes.length]);

  const canSubmit = useMemo(() => {
    if (!question.trim()) return false;
    if (mode === 'single') return selectedRegimes.length === 1;
    return selectedRegimes.length >= 2;
  }, [mode, question, selectedRegimes]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError('');

    try {
      if (mode === 'single') {
        const response = await querySingle({
          token,
          question: question.trim(),
          regime: selectedRegimes[0],
          topK,
        });
        setSingleResult(response);
        setCompareResult(null);
      } else {
        const response = await queryCompare({
          token,
          question: question.trim(),
          regimes: selectedRegimes,
          topK,
        });
        setCompareResult(response);
        setSingleResult(null);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        navigate('/login');
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar glass-card">
        <div>
          <span className="brand-chip">IP-SAKTI Sahayak</span>
          <h1>Ayurveda intellectual property + regulatory assistant</h1>
          <p>Connected to the live backend for jurisdiction-specific and comparative RAG responses.</p>
        </div>
        <div className="topbar-actions">
          <div className="user-card">
            <span className="user-label">Signed in as</span>
            <strong>{userEmail || 'Authenticated user'}</strong>
          </div>
          <button className="secondary-button" onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="workspace-grid">
        <section className="query-card glass-card">
          <div className="section-header">
            <div>
              <span className="section-kicker">Query Console</span>
              <h2>Ask a jurisdiction-aware question</h2>
            </div>
          </div>

          <form className="query-form" onSubmit={handleSubmit}>
            <div className="mode-toggle" role="tablist" aria-label="Query mode">
              <button
                type="button"
                className={mode === 'single' ? 'active' : ''}
                onClick={() => setMode('single')}
              >
                Single jurisdiction
              </button>
              <button
                type="button"
                className={mode === 'compare' ? 'active' : ''}
                onClick={() => setMode('compare')}
              >
                Compare jurisdictions
              </button>
            </div>

            <div className="field-group">
              <label className="field-label">Jurisdictions</label>
              {loadingRegimes ? (
                <div className="loading-box">Loading available regimes…</div>
              ) : (
                <MultiSelect
                  regimes={regimes}
                  selected={selectedRegimes}
                  onChange={setSelectedRegimes}
                  disabled={submitting}
                />
              )}
              <p className="helper-text">
                {mode === 'single'
                  ? 'Select exactly one regime.'
                  : 'Select at least two regimes to run the compare endpoint.'}
              </p>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="question">Question</label>
              <textarea
                id="question"
                rows="6"
                placeholder="Example: Can an Ayurveda formulation claim therapeutic efficacy without additional evidence in India versus the United States?"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                required
              />
            </div>

            <div className="inline-controls">
              <label className="slider-field">
                <span className="field-label">Top K citations</span>
                <div className="range-wrap">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={topK}
                    onChange={(event) => setTopK(Number(event.target.value))}
                  />
                  <strong>{topK}</strong>
                </div>
              </label>
            </div>

            {error ? <div className="status-banner error">{error}</div> : null}

            <button type="submit" className="primary-button" disabled={!canSubmit || submitting || loadingRegimes}>
              {submitting ? 'Generating answer…' : mode === 'single' ? 'Run query' : 'Compare regimes'}
            </button>
          </form>
        </section>

        <section className="results-column">
          {mode === 'single' ? <SingleResultView result={singleResult} /> : <CompareResultView result={compareResult} />}
        </section>
      </main>
    </div>
  );
}

function ProtectedRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  const [token, setToken] = useState(() => getStoredToken());
  const [userEmail, setUserEmail] = useState(() => getStoredEmail());

  function handleLogin(nextToken, email) {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, email);
    setToken(nextToken);
    setUserEmail(email);
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken('');
    setUserEmail('');
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={token ? '/app' : '/login'} replace />} />
      <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute token={token}>
            <Workspace token={token} userEmail={userEmail} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={token ? '/app' : '/login'} replace />} />
    </Routes>
  );
}
