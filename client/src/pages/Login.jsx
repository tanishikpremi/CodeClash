import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ identifier, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-6 py-16">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          <div className="clip-ribbon w-fit bg-clash-green px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
            Player Login
          </div>
          <div className="p-8">
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Welcome Back
            </h1>
            <p className="mt-1 text-sm text-ink-muted">Sign in to enter the CodeClash arena.</p>

            {error && (
              <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="identifier" className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Username or Email
                </label>
                <input
                  id="identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="alex or alex@example.com"
                  className="w-full rounded-lg border border-arena-line bg-arena-well px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-clash-green"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-arena-line bg-arena-well px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-clash-green"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full cursor-pointer py-3 text-xs"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              New to CodeClash?{' '}
              <Link to="/register" className="font-semibold text-clash-green hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
