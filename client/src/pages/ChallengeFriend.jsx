import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Navbar } from '../components/Navbar';

const CATEGORIES = [
  { id: 'DEBUGGING', label: 'Debugging', desc: 'Fix the buggy line in short JavaScript snippets.' },
  { id: 'OUTPUT_PREDICTION', label: 'Predict the Output', desc: 'Trace coercion, loops, scope, and objects.' },
  { id: 'SQL', label: 'SQL', desc: 'Write SELECT queries against sample tables.' },
  { id: 'DSA', label: 'DSA Challenge (Untimed)', desc: '1 LeetCode/HackerRank classic · Judge0 · Unlimited tries · First to solve wins.' },
];

export function ChallengeFriend() {
  const navigate = useNavigate();
  const [category, setCategory] = useState('DEBUGGING');
  const [invite, setInvite] = useState(null);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!invite || invite.status !== 'PENDING') return undefined;

    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/invites/${invite.token}`);
        setInvite(data.invite);
        if (data.invite.status === 'ACCEPTED' && data.invite.matchId) {
          navigate(`/lobby/${data.invite.matchId}`);
        }
      } catch {
        // Ignore transient poll errors while waiting.
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [invite, navigate]);

  const handleCreate = async () => {
    setError('');
    setCreating(true);
    try {
      const { data } = await api.post('/invites', { category });
      setInvite(data.invite);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create invitation.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!invite?.inviteUrl) return;
    await navigator.clipboard.writeText(invite.inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCancel = async () => {
    if (!invite) return;
    setError('');
    try {
      const { data } = await api.post(`/invites/${invite.token}/cancel`);
      setInvite(data.invite);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel invitation.');
    }
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          <div className="clip-ribbon w-fit bg-clash-green px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
            Private 1v1 Duel
          </div>
          <div className="p-8">
            <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
              Challenge a Friend
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Pick a category to generate a one-time invite link valid for 15 minutes.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                {error}
              </div>
            )}

            {!invite || invite.status === 'CANCELLED' || invite.status === 'DECLINED' || invite.status === 'EXPIRED' ? (
              <div className="mt-6 space-y-5">
                {invite && invite.status !== 'PENDING' && (
                  <div className="rounded-lg border border-clash-gold/40 bg-clash-gold/10 px-3 py-2 text-sm text-clash-gold">
                    Previous invitation was {invite.status.toLowerCase()}. Create a new one below.
                  </div>
                )}

                <div className="grid gap-3">
                  {CATEGORIES.map((cat) => {
                    const selected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`cursor-pointer rounded-lg border p-4 text-left transition ${
                          selected
                            ? 'border-clash-green bg-clash-green/12 ring-1 ring-clash-green'
                            : 'border-arena-line bg-arena-well hover:border-ink-muted/50'
                        }`}
                      >
                        <div className="font-display font-bold uppercase tracking-wide text-ink">{cat.label}</div>
                        <div className="mt-0.5 text-xs text-ink-muted">{cat.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={creating}
                  className="btn-primary w-full cursor-pointer py-3 text-xs"
                >
                  {creating ? 'Creating link...' : 'Create Invite Link'}
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="rounded-lg border border-arena-line bg-arena-well p-4">
                  <div className="font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Share this link with your friend
                  </div>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      readOnly
                      value={invite.inviteUrl}
                      className="flex-1 rounded-lg border border-arena-line bg-arena-void px-3 py-2 font-mono text-xs text-clash-green outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="btn-primary cursor-pointer px-4 py-2 text-xs"
                    >
                      {copied ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-ink-muted">
                    Category: <span className="text-ink">{invite.category.replace('_', ' ')}</span> · Expires at{' '}
                    {new Date(invite.expiresAt).toLocaleTimeString()}
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-clash-green/35 bg-clash-green/10 px-4 py-3">
                  <div className="flex items-center gap-3 text-sm text-clash-green">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-clash-green" />
                    Waiting for your friend to accept...
                  </div>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="cursor-pointer font-display text-xs font-bold uppercase text-clash-danger hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
