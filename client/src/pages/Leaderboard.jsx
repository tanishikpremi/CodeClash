import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="clip-btn-sm inline-flex h-8 w-9 items-center justify-center bg-clash-gold font-display text-xs font-extrabold text-arena-void">
        #1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="clip-btn-sm inline-flex h-8 w-9 items-center justify-center bg-clash-green font-display text-xs font-extrabold text-arena-void">
        #2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="clip-btn-sm inline-flex h-8 w-9 items-center justify-center border border-clash-green bg-clash-green/15 font-display text-xs font-extrabold text-clash-green">
        #3
      </span>
    );
  }
  return <span className="inline-flex h-8 w-9 items-center justify-center font-mono text-xs text-ink-muted">#{rank}</span>;
}

export function Leaderboard() {
  const { user, token } = useAuth();
  const [players, setPlayers] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = useCallback(async () => {
    try {
      const { data } = await api.get('/leaderboard');
      setPlayers(data.players || []);
      setUpdatedAt(data.updatedAt);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();

    const onUpdated = () => {
      fetchLeaderboard();
    };

    socket.auth = token ? { token } : {};
    socket.on('leaderboard:updated', onUpdated);
    if (!socket.connected) socket.connect();

    return () => {
      socket.off('leaderboard:updated', onUpdated);
    };
  }, [fetchLeaderboard, token]);

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-clash-green">
              Global Rankings
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-ink sm:text-4xl">
              Leaderboard
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider text-clash-green">
              <span className="h-2 w-2 animate-pulse rounded-full bg-clash-green" />
              Live
            </span>
            {updatedAt && <span>· {new Date(updatedAt).toLocaleTimeString()}</span>}
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-4 py-3 text-sm text-clash-danger">
            {error}
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          {loading ? (
            <div className="p-10 text-center text-sm text-clash-green">Loading rankings...</div>
          ) : players.length === 0 ? (
            <div className="p-10 text-center text-sm text-ink-muted">No players yet. Be the first to compete!</div>
          ) : (
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-arena-line bg-arena-well font-display text-[11px] font-bold uppercase tracking-widest text-ink-muted">
                <tr>
                  <th className="px-5 py-4">Rank</th>
                  <th className="px-5 py-4">Player</th>
                  <th className="px-5 py-4 text-right">Points</th>
                  <th className="px-5 py-4 text-right">Matches</th>
                  <th className="px-5 py-4 text-right">Win Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-arena-line/70">
                {players.map((p) => {
                  const isMe = user?.id === p.userId;
                  return (
                    <tr
                      key={p.userId}
                      className={`transition ${isMe ? 'bg-clash-green/10' : 'hover:bg-arena-well/60'}`}
                    >
                      <td className="px-5 py-3.5">
                        <RankBadge rank={p.rank} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar id={p.avatar} size="sm" />
                          <div>
                            <div className="font-display font-bold uppercase text-ink">
                              {p.displayName}{' '}
                              {isMe && <span className="text-[11px] font-normal text-clash-green">(You)</span>}
                            </div>
                            <div className="text-xs text-ink-muted">@{p.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-display text-base font-extrabold text-clash-gold">
                        {p.points}
                      </td>
                      <td className="px-5 py-3.5 text-right text-ink-muted">{p.matchesPlayed}</td>
                      <td className="px-5 py-3.5 text-right font-display font-bold text-clash-green">
                        {p.winRate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
