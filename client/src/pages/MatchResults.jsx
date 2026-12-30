import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

function formatSeconds(ms) {
  return `${((ms || 0) / 1000).toFixed(1)}s`;
}

export function MatchResults() {
  const { matchId } = useParams();
  const { user, refreshUser } = useAuth();
  const [state, setState] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/matches/${matchId}/state`)
      .then(({ data }) => {
        if (active) {
          setState(data.state);
          refreshUser();
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Could not load match results.');
      });
    return () => {
      active = false;
    };
  }, [matchId, refreshUser]);

  if (error) {
    return (
      <div className="min-h-screen bg-arena-void">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 py-16 text-center text-clash-danger">{error}</main>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen bg-arena-void">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 py-16 text-center text-clash-green">Loading results...</main>
      </div>
    );
  }

  const winner = state.players.find((p) => p.id === state.winnerId);
  const isCancelled = state.status === 'CANCELLED';
  const iWon = state.winnerId === user.id;

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          <div className={`clip-ribbon w-fit px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void ${iWon ? 'bg-clash-green' : 'bg-clash-gold'}`}>
            Match Results · {state.category.replace('_', ' ')}
          </div>

          <div className="p-8 text-center">
            <h1 className={`font-display text-4xl font-extrabold uppercase tracking-wide sm:text-5xl ${
              isCancelled ? 'text-ink-muted' : !winner ? 'text-clash-gold' : iWon ? 'text-clash-green' : 'text-ink'
            }`}>
              {isCancelled
                ? 'Match Cancelled'
                : !winner
                  ? "It's a Draw!"
                  : iWon
                    ? 'Victory!'
                    : `${winner.displayName} Wins!`}
            </h1>

            {isCancelled && (
              <p className="mt-2 text-sm text-ink-muted">
                Both players left the match — no stats or points were changed.
              </p>
            )}

            <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
              {state.players.map((p) => {
                const isWinner = p.id === state.winnerId;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-5 ${
                      isWinner
                        ? 'border-clash-green/60 bg-clash-green/10'
                        : 'border-arena-line bg-arena-well'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar id={p.avatar} size="lg" />
                      <div>
                        <div className="font-display font-bold uppercase text-ink">{p.displayName}</div>
                        <div className="text-xs text-ink-muted">@{p.username}</div>
                        {p.result && (
                          <span
                            className={`mt-1 inline-block font-display text-[10px] font-bold uppercase tracking-widest ${
                              p.result === 'WIN'
                                ? 'text-clash-green'
                                : p.result === 'LOSS'
                                  ? 'text-clash-danger'
                                  : 'text-clash-gold'
                            }`}
                          >
                            {p.result}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                      <Metric label="Score" value={`${p.score} pts`} />
                      <Metric
                        label={state.untimed ? 'Attempts' : 'Correct'}
                        value={state.untimed ? `${p.attemptsCount || 0} tries` : `${p.correctCount} / ${state.totalQuestions}`}
                      />
                      <Metric label="Time (correct)" value={formatSeconds(p.totalTimeMs)} />
                      <Metric
                        label="Total Earned"
                        value={`+${p.totalEarned}${p.bonusPoints ? ` (+${p.bonusPoints} win)` : ''}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/challenge" className="btn-primary px-6 py-2.5 text-xs">
                Challenge Again
              </Link>
              <Link to="/leaderboard" className="btn-gold px-6 py-2.5 text-xs">
                Leaderboard
              </Link>
              <Link to="/dashboard" className="btn-ghost px-6 py-2.5 text-xs">
                Arena
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-lg border border-arena-line bg-arena-card px-3 py-2">
      <div className="font-display text-[10px] font-bold uppercase tracking-wider text-ink-muted">{label}</div>
      <div className="mt-0.5 font-display font-bold text-ink">{value}</div>
    </div>
  );
}
