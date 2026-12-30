import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';

const CATEGORIES = [
  { id: 'RANDOM', label: 'Random', desc: 'Fastest queue — match with any category.' },
  { id: 'DEBUGGING', label: 'Debugging', desc: 'Fix the buggy line in JavaScript snippets.' },
  { id: 'OUTPUT_PREDICTION', label: 'Predict the Output', desc: 'Trace JS coercion, loops, scope, and objects.' },
  { id: 'SQL', label: 'SQL', desc: 'Write SELECT queries against sample tables.' },
  { id: 'DSA', label: 'DSA (Untimed)', desc: '1 classic problem · Unlimited tries · First solve wins.' },
];

export function Matchmaking() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [category, setCategory] = useState('RANDOM');
  const [searching, setSearching] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const onMatchFound = (payload) => {
      setSearching(false);
      navigate(`/lobby/${payload.matchId}`);
    };

    const onQueueLeft = () => {
      setSearching(false);
      setElapsedSec(0);
    };

    socket.auth = { token };
    socket.on('match:found', onMatchFound);
    socket.on('queue:left', onQueueLeft);
    if (!socket.connected) socket.connect();

    return () => {
      socket.off('match:found', onMatchFound);
      socket.off('queue:left', onQueueLeft);
      if (socket.connected) {
        socket.emit('queue:leave');
      }
    };
  }, [navigate, token]);

  useEffect(() => {
    if (!searching) return undefined;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [searching]);

  const handleFindMatch = () => {
    setError('');
    setElapsedSec(0);
    socket.auth = { token };
    if (!socket.connected) socket.connect();

    socket.emit('queue:join', { category }, (res) => {
      if (!res?.ok) {
        setError(res?.error || 'Could not join matchmaking queue.');
        setSearching(false);
        return;
      }
      if (!res.matched) {
        setSearching(true);
      }
    });
  };

  const handleCancel = () => {
    socket.emit('queue:leave', () => {
      setSearching(false);
      setElapsedSec(0);
    });
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          <div className="clip-ribbon w-fit bg-clash-gold px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
            Online Queue
          </div>
          <div className="p-8">
            <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
              Find Online Players
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Random matches with any category. Specific categories match with the same category.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                {error}
              </div>
            )}

            {searching ? (
              <div className="mt-10 flex flex-col items-center py-6 text-center">
                <div className="relative flex h-24 w-24 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clash-gold/25" />
                  <span className="relative inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-clash-gold bg-clash-gold/15 text-2xl">
                    ⚔️
                  </span>
                </div>
                <h2 className="mt-6 font-display text-xl font-bold uppercase text-ink">
                  Searching for Opponent
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Queue: <span className="font-semibold text-clash-gold">{category.replace('_', ' ')}</span> ·{' '}
                  <span className="font-mono">{elapsedSec}s</span>
                </p>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="btn-ghost mt-8 cursor-pointer px-6 py-2.5 text-xs"
                >
                  Cancel Search
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  {CATEGORIES.map((cat) => {
                    const selected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`cursor-pointer rounded-lg border p-4 text-left transition ${
                          selected
                            ? 'border-clash-gold bg-clash-gold/12 ring-1 ring-clash-gold'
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
                  onClick={handleFindMatch}
                  className="btn-gold w-full cursor-pointer py-3 text-xs"
                >
                  Find Match
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
