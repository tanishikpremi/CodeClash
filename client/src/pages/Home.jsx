import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { StatusCard } from '../components/StatusCard';

const ARENA_MODES = [
  {
    key: 'DEBUGGING',
    ribbon: 'bg-clash-green text-arena-void',
    accent: 'text-clash-green',
    badge: 'JS DEBUG',
    title: 'OF BUGS',
    lead: 'FIX THE LINE',
    desc: 'Spot and patch the broken line in short JavaScript snippets before the clock runs out.',
    reward: '120 PTS MAX',
  },
  {
    key: 'OUTPUT_PREDICTION',
    ribbon: 'bg-clash-gold text-arena-void',
    accent: 'text-clash-gold',
    badge: 'TRACE CODE',
    title: 'PREDICTION',
    lead: 'OUTPUT',
    desc: 'Trace coercion, closures, scope, and references in your head and type the exact output.',
    reward: '+50 WIN BONUS',
  },
  {
    key: 'SQL',
    ribbon: 'bg-clash-green text-arena-void',
    accent: 'text-clash-green',
    badge: 'READ-ONLY SQL',
    title: 'OF QUERIES',
    lead: 'MASTER',
    desc: 'Write safe SELECT queries with JOINs, GROUP BY, and subqueries against live challenge tables.',
    reward: '5 QUESTIONS',
  },
  {
    key: 'DSA',
    ribbon: 'bg-clash-gold text-arena-void',
    accent: 'text-clash-gold',
    badge: 'JUDGE0 · ∞ TRIES',
    title: 'ARENA',
    lead: 'UNTIMED DSA',
    desc: '30 LeetCode & HackerRank classics. Unlimited attempts, JS/Python/C++/Java, first to pass wins.',
    reward: '1 Q · FIRST SOLVE',
  },
];

export function Home() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ DEBUGGING: 8, OUTPUT_PREDICTION: 8, SQL: 8, DSA: 30 });
  const [apiStatus, setApiStatus] = useState({ status: 'checking', detail: 'Calling GET /api/health' });
  const [dbStatus, setDbStatus] = useState({ status: 'checking', detail: 'Waiting for API...' });
  const [redisStatus, setRedisStatus] = useState({ status: 'checking', detail: 'Waiting for API...' });
  const [socketStatus, setSocketStatus] = useState({ status: 'checking', detail: 'Connecting...' });

  const checkHealth = useCallback(async () => {
    setApiStatus({ status: 'checking', detail: 'Calling GET /api/health' });
    setDbStatus({ status: 'checking', detail: 'Checking PostgreSQL...' });
    setRedisStatus({ status: 'checking', detail: 'Checking Redis...' });

    try {
      const [{ data }, summaryRes] = await Promise.all([
        api.get('/health'),
        api.get('/questions/summary').catch(() => null),
      ]);
      if (summaryRes?.data?.counts) {
        setCounts(summaryRes.data.counts);
      }
      setApiStatus({
        status: 'connected',
        detail: `Status: ${data.status} (${new Date(data.timestamp).toLocaleTimeString()})`,
      });
      setDbStatus({
        status: data.dependencies.database.status,
        detail: data.dependencies.database.message || 'PostgreSQL responded to SELECT 1',
      });
      setRedisStatus({
        status: data.dependencies.redis.status,
        detail: data.dependencies.redis.message || 'Redis responded to PING',
      });
    } catch (err) {
      const msg = err.message || 'Unable to reach backend';
      setApiStatus({ status: 'disconnected', detail: msg });
      setDbStatus({ status: 'disconnected', detail: 'API unreachable' });
      setRedisStatus({ status: 'disconnected', detail: 'API unreachable' });
    }
  }, []);

  useEffect(() => {
    checkHealth();

    const onConnect = () => {
      socket.emit('ping:check', (res) => {
        setSocketStatus({
          status: res?.ok ? 'connected' : 'degraded',
          detail: res?.ok ? `Live socket (${socket.id})` : 'Ping failed',
        });
      });
    };

    const onConnectError = (err) => {
      setSocketStatus({ status: 'disconnected', detail: err.message || 'Socket connection failed' });
    };

    const onDisconnect = () => {
      setSocketStatus({ status: 'disconnected', detail: 'Disconnected from server' });
    };

    socket.on('connect', onConnect);
    socket.on('connect_error', onConnectError);
    socket.on('disconnect', onDisconnect);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('connect_error', onConnectError);
      socket.off('disconnect', onDisconnect);
    };
  }, [checkHealth]);

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />

      {/* Hero Banner */}
      <section className="hero-bg relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-wide text-ink sm:text-6xl lg:text-7xl">
              Code<span className="text-clash-green">Clash</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-ink-muted sm:text-lg">
              Head-to-head 1v1 coding battles. Five timed challenges, live opponent scoring, zero fluff.
              Challenge a friend by link or drop into the global queue.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              {user ? (
                <>
                  <Link to="/dashboard" className="btn-primary px-7 py-3 text-sm">
                    Enter Arena
                  </Link>
                  <Link to="/leaderboard" className="btn-ghost px-7 py-3 text-sm">
                    Leaderboard
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn-primary px-7 py-3 text-sm">
                    Create Player
                  </Link>
                  <Link to="/login" className="btn-ghost px-7 py-3 text-sm">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="clip-card border border-arena-line bg-arena-card/95 p-6 shadow-2xl shadow-black/60">
              <div className="flex items-center justify-between border-b border-arena-line pb-3">
                <span className="font-display text-xs font-bold uppercase tracking-[0.16em] text-clash-green">
                  Live Duel Preview
                </span>
                <span className="font-mono text-sm font-semibold text-clash-gold">04:12</span>
              </div>
              <pre className="mt-4 overflow-x-auto bg-arena-well p-4 font-mono text-xs leading-relaxed text-clash-green">
{`function sumArray(nums) {
  let total = 0;
  for (let i = 0; i <= nums.length; i++) {
    total += nums[i];
  }
  return total;
}`}
              </pre>
              <div className="mt-4 flex items-center justify-between text-xs text-ink-muted">
                <span>100 pts base · +20 speed bonus</span>
                <span className="font-display font-bold uppercase text-clash-gold">+50 win</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signature angled green divider from reference */}
      <div className="hero-v-divider w-full" aria-hidden="true" />

      {/* Three Category Cards matching reference tournament cards */}
      <section className="bg-arena-band py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-clash-green">
              Three Arenas
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wide text-ink sm:text-4xl">
              Pick Your Battleground
            </h2>
            <div className="mx-auto mt-4 h-1 w-14 bg-clash-green" />
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ARENA_MODES.map((mode) => (
              <div
                key={mode.key}
                className="flex flex-col overflow-hidden rounded-xl border border-arena-line bg-arena-card transition hover:border-clash-green/50"
              >
                <div className="flex items-center justify-between pr-4">
                  <div className={`clip-ribbon px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider ${mode.ribbon}`}>
                    {mode.badge}
                  </div>
                  <span className="font-mono text-xs font-semibold text-ink-muted">
                    {counts[mode.key] ?? 8} Qs
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6 text-center">
                  <div className="font-display text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">
                    {mode.lead}
                  </div>
                  <h3 className={`mt-1 font-display text-2xl font-extrabold uppercase tracking-wide ${mode.accent}`}>
                    {mode.title}
                  </h3>

                  <div className="mt-5 rounded-lg border border-arena-line bg-arena-well px-4 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-clash-gold">
                    {mode.reward}
                  </div>

                  <p className="mt-5 flex-1 text-sm leading-relaxed text-ink-muted">{mode.desc}</p>

                  <Link
                    to={user ? '/matchmaking' : '/register'}
                    className="btn-ghost mt-6 w-full py-2.5 text-xs"
                  >
                    Play Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Active System Status Rows matching reference "Active Tournament" horizontal rows */}
      <section className="bg-arena-void py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-clash-green">
                Arena Diagnostics
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide text-ink sm:text-3xl">
                Live Infrastructure
              </h2>
            </div>
            <button
              type="button"
              onClick={checkHealth}
              className="btn-ghost cursor-pointer px-4 py-2 text-xs"
            >
              Recheck
            </button>
          </div>

          <div className="space-y-3">
            <StatusCard label="REST API (Express)" status={apiStatus.status} detail={apiStatus.detail} />
            <StatusCard label="Socket.IO Realtime" status={socketStatus.status} detail={socketStatus.detail} />
            <StatusCard label="PostgreSQL (Prisma)" status={dbStatus.status} detail={dbStatus.detail} />
            <StatusCard label="Redis (Upstash Queue)" status={redisStatus.status} detail={redisStatus.detail} />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-arena-line bg-arena-band py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-ink-muted sm:flex-row sm:px-6">
          <div className="font-display text-sm font-extrabold uppercase tracking-wider text-ink">
            CODE<span className="text-clash-green">CLASH</span>
          </div>
          <p>Real-time 1v1 competitive coding arena · Debugging · Output Prediction · SQL</p>
        </div>
      </footer>
    </div>
  );
}
