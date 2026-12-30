import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AVATARS } from '../config/avatars';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    displayName: '',
    email: '',
    password: '',
    avatar: AVATARS[0].id,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        ...form,
        displayName: form.displayName.trim() || form.username.trim(),
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col justify-center px-6 py-12">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          <div className="clip-ribbon w-fit bg-clash-gold px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
            New Player
          </div>
          <div className="p-8">
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Create Your Player
            </h1>
            <p className="mt-1 text-sm text-ink-muted">Pick an avatar and enter the 1v1 arena.</p>

            {error && (
              <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="username" className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    required
                    value={form.username}
                    onChange={update('username')}
                    placeholder="byte_master"
                    className="w-full rounded-lg border border-arena-line bg-arena-well px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-clash-green"
                  />
                </div>

                <div>
                  <label htmlFor="displayName" className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Display Name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    value={form.displayName}
                    onChange={update('displayName')}
                    placeholder="Alex"
                    className="w-full rounded-lg border border-arena-line bg-arena-well px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-clash-green"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={update('email')}
                  placeholder="alex@example.com"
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
                  minLength={6}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-arena-line bg-arena-well px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-clash-green"
                />
              </div>

              <div>
                <span className="mb-2 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Choose Avatar
                </span>
                <div className="grid grid-cols-4 gap-3">
                  {AVATARS.map((item) => {
                    const selected = form.avatar === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, avatar: item.id }))}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-2 transition ${
                          selected
                            ? 'border-clash-green bg-clash-green/15 ring-1 ring-clash-green'
                            : 'border-arena-line bg-arena-well hover:border-ink-muted/50'
                        }`}
                      >
                        <Avatar id={item.id} size="md" />
                        <span className="text-[11px] font-medium text-ink-muted">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full cursor-pointer py-3 text-xs"
              >
                {submitting ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-clash-green hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
