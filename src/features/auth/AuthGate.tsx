import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Coffee, LockKeyhole, ShieldCheck } from 'lucide-react';
import { AdminApp } from '../admin/AdminApp';
import './auth.css';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ??
  'http://127.0.0.1:4000/api/v1';

type AuthUser = {
  id: number;
  username: string;
  name: string;
  role: string;
};

type ApiResponse<T> = {
  data?: T;
  error?: string;
  message?: string;
};

type Screen = 'checking' | 'login' | 'enroll' | 'workspace';

async function apiRequest<T>(
  path: string,
  method = 'GET',
  body?: Record<string, string>,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const result = await response.json().catch(() => ({})) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(
      result.message ??
      result.error ??
      `Request failed (${response.status}).`,
    );
  }

  return result.data as T;
}

function readInvitationToken(): string | null {
  if (window.location.pathname.replace(/\/+$/, '') !== '/enroll') {
    return null;
  }

  const params = new URLSearchParams(window.location.hash.slice(1));
  const token = params.get('token');

  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${window.location.search}`,
  );

  return token;
}

export function AuthGate() {
  const [screen, setScreen] = useState<Screen>('checking');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invitationToken, setInvitationToken] = useState<string | null>(null);
  const [invitation, setInvitation] = useState<{
    username: string;
    name: string;
    expiresAt: string;
  } | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';

    if (pathname === '/setup') {
      apiRequest<{
        token: string;
      }>('/auth/bootstrap', 'POST', {})
        .then(async ({ token }) => {
          setInvitationToken(token);

          const data = await apiRequest<{
            valid: boolean;
            username: string;
            name: string;
            expiresAt: string;
          }>('/invitations/validate', 'POST', { token });

          setInvitation(data);
          setScreen('enroll');
        })
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : 'Administrator setup could not start.');
          setScreen('enroll');
        });

      return;
    }

    const token = readInvitationToken();

    if (pathname === '/enroll') {
      if (!token) {
        setError('This invitation link is missing its security token.');
        setScreen('enroll');
        return;
      }

      setInvitationToken(token);

      apiRequest<{
        valid: boolean;
        username: string;
        name: string;
        expiresAt: string;
      }>('/invitations/validate', 'POST', { token })
        .then((data) => {
          setInvitation(data);
          setScreen('enroll');
        })
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : 'Invitation validation failed.');
          setScreen('enroll');
        });

      return;
    }

    apiRequest<{ user: AuthUser }>('/auth/me')
      .then((data) => {
        setUser(data.user);
        setScreen('workspace');
      })
      .catch(() => {
        setScreen('login');
      });
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const data = await apiRequest<{ user: AuthUser }>(
        '/auth/login',
        'POST',
        { username: username.trim(), password },
      );

      setUser(data.user);
      setPassword('');
      setScreen('workspace');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setError('Your password must contain 8–128 characters.');
      return;
    }

    if (!invitationToken) {
      setError('The invitation token is unavailable.');
      return;
    }

    setBusy(true);

    try {
      const data = await apiRequest<{
        enrolled: boolean;
        user: AuthUser;
      }>('/invitations/accept', 'POST', {
        token: invitationToken,
        password,
      });

      setUser(data.user);
      setInvitationToken(null);
      setPassword('');
      setConfirmPassword('');
      window.history.replaceState(null, '', '/');
      setScreen('workspace');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enrollment failed.');
    } finally {
      setBusy(false);
    }
  }

  if (screen === 'checking') {
    return (
      <div className="auth-loading">
        <div className="auth-loading-mark"><Coffee size={23} /></div>
        <span>Restoring your workspace…</span>
      </div>
    );
  }

  if (screen === 'workspace' && user) {
    return <AdminApp />;
  }

  const enrollmentMode = screen === 'enroll';

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-mark"><Coffee size={23} /></div>
          <div>
            <strong>Subhashree</strong>
            <span>CAFÉ MANAGEMENT</span>
          </div>
        </div>

        <div className="auth-intro">
          <div className="auth-security-icon">
            {enrollmentMode ? <ShieldCheck size={21} /> : <LockKeyhole size={21} />}
          </div>
          <span className="auth-eyebrow">
            {enrollmentMode ? 'ACCOUNT ENROLLMENT' : 'SECURE STAFF ACCESS'}
          </span>
          <h1>{enrollmentMode ? 'Set up your account' : 'Welcome back'}</h1>
          <p>
            {enrollmentMode
              ? 'Create your personal password to activate your Subhashree account.'
              : 'Sign in to continue to your café workspace.'}
          </p>
        </div>

        {enrollmentMode && invitation && (
          <div className="auth-invitation">
            <span>ACCOUNT INVITATION</span>
            <strong>{invitation.name}</strong>
            <small>@{invitation.username}</small>
          </div>
        )}

        {error && <div className="auth-error" role="alert">{error}</div>}

        {enrollmentMode ? (
          invitation && (
            <form className="auth-form" onSubmit={handleEnrollment}>
              <label>
                Create password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
              </label>
              <label>
                Confirm password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter your password again"
                  required
                />
              </label>
              <p className="auth-hint">
                Use a unique password that you do not use for another account.
              </p>
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Activating account…' : 'Activate account'}
                {!busy && <ArrowRight size={17} />}
              </button>
            </form>
          )
        ) : (
          <form className="auth-form" onSubmit={handleLogin}>
            <label>
              Username
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter your username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </label>
            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <ShieldCheck size={14} />
          <span>Secure access · Subhashree Café Management</span>
        </div>
      </section>
    </main>
  );
}
