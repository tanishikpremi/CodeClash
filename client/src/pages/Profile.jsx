import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AVATARS } from '../config/avatars';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

export function Profile() {
  const { user, setUser } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatar, setAvatar] = useState(user.avatar);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const stats = user.stats;

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const { data } = await api.patch('/profile/me', { displayName, avatar });
      setUser(data.user);
      setMessage('Profile updated!');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <section className="overflow-hidden rounded-xl border border-arena-line bg-arena-card md:col-span-1">
            <div className="clip-ribbon w-fit bg-clash-gold px-4 py-1.5 font-display text-[11px] font-extrabold uppercase tracking-wider text-arena-void">
              Rank #{stats.rank}
            </div>
            <div className="p-6">
              <div className="flex flex-col items-center text-center">
                <Avatar id={avatar} size="xl" />
                <h1 className="mt-4 font-display text-xl font-extrabold uppercase text-ink">
                  {displayName || user.displayName}
                </h1>
                <p className="text-sm text-clash-green">@{user.username}</p>
                <p className="mt-1 text-xs text-ink-muted">{user.email}</p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 text-center">
                <StatBox label="Points" value={stats.points} accent="text-clash-gold" />
                <StatBox label="Win Rate" value={`${stats.winRate}%`} accent="text-clash-green" />
                <StatBox label="Played" value={stats.matchesPlayed} />
                <StatBox label="Correct" value={stats.correctAnswers} />
                <StatBox label="Won" value={stats.wins} accent="text-clash-green" />
                <StatBox label="Lost" value={stats.losses} accent="text-clash-danger" />
                <div className="col-span-2">
                  <StatBox label="Drawn" value={stats.draws} accent="text-clash-gold" />
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-arena-line bg-arena-card md:col-span-2">
            <div className="clip-ribbon w-fit bg-clash-green px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
              Player Settings
            </div>
            <div className="p-6">
              <h2 className="font-display text-xl font-bold uppercase text-ink">Edit Profile</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Your email is private and only visible to you.
              </p>

              {message && (
                <div className="mt-4 rounded-lg border border-clash-green/40 bg-clash-green/10 px-3 py-2 text-sm text-clash-green">
                  {message}
                </div>
              )}
              {error && (
                <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                  {error}
                </div>
              )}

              <form onSubmit={handleSave} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="displayName" className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Display Name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={30}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-lg border border-arena-line bg-arena-well px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-clash-green"
                  />
                </div>

                <div>
                  <span className="mb-2 block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Avatar
                  </span>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {AVATARS.map((item) => {
                      const selected = avatar === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setAvatar(item.id)}
                          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border p-3 transition ${
                            selected
                              ? 'border-clash-green bg-clash-green/15 ring-1 ring-clash-green'
                              : 'border-arena-line bg-arena-well hover:border-ink-muted/50'
                          }`}
                        >
                          <Avatar id={item.id} size="md" />
                          <span className="text-xs font-medium text-ink-muted">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary cursor-pointer px-6 py-2.5 text-xs"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function StatBox({ label, value, accent = 'text-ink' }) {
  return (
    <div className="rounded-lg border border-arena-line bg-arena-well px-3 py-2.5">
      <div className={`font-display text-lg font-extrabold ${accent}`}>{value}</div>
      <div className="font-display text-[10px] font-bold uppercase tracking-widest text-ink-muted">{label}</div>
    </div>
  );
}
