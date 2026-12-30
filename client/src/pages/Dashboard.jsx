import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

export function Dashboard() {
  const { user } = useAuth();
  const stats = user?.stats || {};

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Player HUD Banner */}
        <section className="clip-card flex flex-col justify-between gap-6 border border-arena-line bg-arena-card p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Avatar id={user.avatar} size="lg" />
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-clash-green">
                Ready for battle
              </p>
              <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink sm:text-3xl">
                {user.displayName}
              </h1>
              <p className="text-sm text-ink-muted">@{user.username} · Global Rank #{stats.rank ?? 1}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center sm:gap-4">
            <div className="rounded-lg border border-arena-line bg-arena-well px-4 py-3">
              <div className="font-display text-xl font-extrabold text-clash-gold">{stats.points ?? 0}</div>
              <div className="font-display text-[10px] font-bold uppercase tracking-widest text-ink-muted">Points</div>
            </div>
            <div className="rounded-lg border border-arena-line bg-arena-well px-4 py-3">
              <div className="font-display text-xl font-extrabold text-clash-green">{stats.winRate ?? 0}%</div>
              <div className="font-display text-[10px] font-bold uppercase tracking-widest text-ink-muted">Win Rate</div>
            </div>
            <div className="rounded-lg border border-arena-line bg-arena-well px-4 py-3">
              <div className="font-display text-xl font-extrabold text-ink">{stats.matchesPlayed ?? 0}</div>
              <div className="font-display text-[10px] font-bold uppercase tracking-widest text-ink-muted">Matches</div>
            </div>
          </div>
        </section>

        {/* Two Main Actions */}
        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-xl border border-arena-line bg-arena-card transition hover:border-clash-green/60">
            <div className="clip-ribbon w-fit bg-clash-green px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
              Private Duel
            </div>
            <div className="flex flex-1 flex-col justify-between p-7">
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                  Challenge a Friend
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Pick a category, generate a one-time invite link, and face off in a private 1v1 lobby.
                </p>
              </div>
              <Link to="/challenge" className="btn-primary mt-6 w-fit px-6 py-2.5 text-xs">
                Create Invite
              </Link>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-xl border border-arena-line bg-arena-card transition hover:border-clash-gold/60">
            <div className="clip-ribbon w-fit bg-clash-gold px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
              Live Queue
            </div>
            <div className="flex flex-1 flex-col justify-between p-7">
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                  Find Online Players
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Jump into the Redis matchmaking queue and get paired with an online opponent in seconds.
                </p>
              </div>
              <Link to="/matchmaking" className="btn-gold mt-6 w-fit px-6 py-2.5 text-xs">
                Find Match
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-arena-line pt-6 text-sm">
          <Link to="/leaderboard" className="font-display text-xs font-bold uppercase tracking-wider text-clash-gold hover:underline">
            View Global Leaderboard
          </Link>
          <Link to="/profile" className="font-display text-xs font-bold uppercase tracking-wider text-clash-green hover:underline">
            Edit Profile &amp; Avatar
          </Link>
        </div>
      </main>
    </div>
  );
}
