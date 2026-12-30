import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

export function AcceptInvite() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/invites/${token}`)
      .then(({ data }) => {
        if (active) setInvite(data.invite);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Invitation not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleAccept = async () => {
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post(`/invites/${token}/accept`);
      navigate(`/lobby/${data.matchId}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not accept invitation.');
      setBusy(false);
    }
  };

  const handleDecline = async () => {
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post(`/invites/${token}/decline`);
      setInvite(data.invite);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not decline invitation.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card text-center shadow-2xl shadow-black/50">
          <div className="clip-ribbon w-fit bg-clash-gold px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
            Match Invite
          </div>
          <div className="p-8">
            {loading ? (
              <div className="py-8 text-sm text-clash-green">Loading invitation...</div>
            ) : error && !invite ? (
              <>
                <h1 className="font-display text-2xl font-bold uppercase text-clash-danger">Invalid Invite</h1>
                <p className="mt-2 text-sm text-ink-muted">{error}</p>
                <Link to="/dashboard" className="btn-primary mt-6 w-full py-2.5 text-xs">
                  Back to Arena
                </Link>
              </>
            ) : (
              <>
                <div className="flex justify-center">
                  <Avatar id={invite.host.avatar} size="xl" />
                </div>
                <h1 className="mt-4 font-display text-2xl font-extrabold uppercase text-ink">
                  {invite.host.displayName} Challenged You
                </h1>
                <p className="mt-1 text-sm text-ink-muted">
                  @{invite.host.username} ·{' '}
                  <span className="font-semibold text-clash-green">
                    {invite.category.replace('_', ' ')}
                  </span>
                </p>

                {error && (
                  <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                    {error}
                  </div>
                )}

                {invite.status !== 'PENDING' ? (
                  <div className="mt-6 space-y-4">
                    <div className="rounded-lg border border-arena-line bg-arena-well px-4 py-3 text-sm text-ink-muted">
                      This invitation is <span className="font-bold text-ink">{invite.status}</span>.
                    </div>
                    {invite.status === 'ACCEPTED' && invite.matchId ? (
                      <Link to={`/lobby/${invite.matchId}`} className="btn-primary w-full py-2.5 text-xs">
                        Open Lobby
                      </Link>
                    ) : (
                      <Link to="/dashboard" className="btn-ghost w-full py-2.5 text-xs">
                        Back to Arena
                      </Link>
                    )}
                  </div>
                ) : invite.isHost ? (
                  <div className="mt-6 space-y-3">
                    <p className="text-sm text-clash-gold">
                      You created this invite. Share the URL with a friend so they can accept.
                    </p>
                    <Link to="/dashboard" className="btn-ghost w-full py-2.5 text-xs">
                      Back to Arena
                    </Link>
                  </div>
                ) : (
                  <div className="mt-6 flex gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDecline}
                      className="btn-ghost flex-1 cursor-pointer border-arena-line py-2.5 text-xs text-ink-muted hover:bg-clash-danger hover:text-white"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleAccept}
                      className="btn-primary flex-1 cursor-pointer py-2.5 text-xs"
                    >
                      {busy ? 'Joining...' : 'Accept'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
