import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

export function GameLobby() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [lobby, setLobby] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    const joinRoom = () => {
      socket.emit('room:join', { matchId }, (res) => {
        if (!active) return;
        if (res?.ok) {
          setLobby((prev) => ({ ...prev, ...res.state }));
          setError('');
        } else if (res?.error) {
          setError(res.error);
        }
      });
    };

    const onRoomState = (state) => {
      if (active && state.matchId === matchId) {
        setLobby((prev) => ({ ...prev, ...state }));
      }
    };

    const onGameStart = (payload) => {
      if (active && payload.matchId === matchId) {
        navigate(`/game/${matchId}`, { replace: true });
      }
    };

    api
      .get(`/matches/${matchId}/lobby`)
      .then(({ data }) => {
        if (!active) return;
        if (data.lobby.status === 'ACTIVE') {
          navigate(`/game/${matchId}`, { replace: true });
          return;
        }
        if (data.lobby.status === 'COMPLETED') {
          navigate(`/results/${matchId}`, { replace: true });
          return;
        }
        setLobby(data.lobby);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Unable to load lobby.');
      });

    socket.auth = { token };
    socket.on('connect', joinRoom);
    socket.on('room:state', onRoomState);
    socket.on('game:start', onGameStart);

    if (socket.connected) {
      joinRoom();
    } else {
      socket.connect();
    }

    return () => {
      active = false;
      socket.off('connect', joinRoom);
      socket.off('room:state', onRoomState);
      socket.off('game:start', onGameStart);
    };
  }, [matchId, navigate, token]);

  const me = lobby?.players?.find((p) => p.id === user.id);

  const toggleReady = () => {
    if (!me) return;
    setBusy(true);
    socket.emit('player:ready', { matchId, ready: !me.ready }, (res) => {
      setBusy(false);
      if (!res?.ok) {
        setError(res?.error || 'Could not update ready status.');
      }
    });
  };

  const handleCancel = async () => {
    if (!lobby?.inviteToken) return;
    setBusy(true);
    try {
      await api.post(`/invites/${lobby.inviteToken}/cancel`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel lobby.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-arena-line bg-arena-card shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between pr-6">
            <div className="clip-ribbon bg-clash-green px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
              Game Lobby
            </div>
            {lobby?.status && (
              <span
                className={`font-display text-xs font-bold uppercase tracking-widest ${
                  lobby.status === 'ACTIVE'
                    ? 'text-clash-green'
                    : lobby.status === 'CANCELLED'
                      ? 'text-clash-danger'
                      : 'text-clash-gold'
                }`}
              >
                {lobby.status}
              </span>
            )}
          </div>

          <div className="p-8">
            <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
              {lobby?.category ? lobby.category.replace('_', ' ') : 'Loading...'}
            </h1>

            {error && (
              <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-3 py-2 text-sm text-clash-danger">
                {error}
              </div>
            )}

            {lobby?.status === 'CANCELLED' ? (
              <div className="mt-8 space-y-4 text-center">
                <p className="text-ink-muted">
                  {lobby.reason === 'ready_timeout'
                    ? 'Lobby cancelled because a player did not ready up within 30 seconds.'
                    : 'This lobby was cancelled by the host.'}
                </p>
                <Link to="/dashboard" className="btn-primary px-6 py-2.5 text-xs">
                  Back to Arena
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {(lobby?.players || []).map((player) => (
                    <div
                      key={player.id}
                      className={`flex items-center gap-4 rounded-xl border p-5 transition ${
                        player.ready
                          ? 'border-clash-green/60 bg-clash-green/10'
                          : 'border-arena-line bg-arena-well'
                      }`}
                    >
                      <Avatar id={player.avatar} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-lg font-bold uppercase text-ink">
                          {player.displayName}{' '}
                          {player.id === user.id && <span className="text-xs font-normal text-ink-muted">(You)</span>}
                        </div>
                        <div className="truncate text-xs text-ink-muted">@{player.username}</div>
                        <span
                          className={`mt-2 inline-block font-display text-[11px] font-bold uppercase tracking-widest ${
                            player.ready ? 'text-clash-green' : 'text-ink-muted'
                          }`}
                        >
                          {player.ready ? '● Ready' : '○ Waiting'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={busy || !me}
                    onClick={toggleReady}
                    className={`cursor-pointer px-7 py-2.5 text-xs ${
                      me?.ready ? 'btn-gold' : 'btn-primary'
                    }`}
                  >
                    {me?.ready ? 'Cancel Ready' : "I'm Ready"}
                  </button>

                  {lobby?.isHost && lobby?.inviteToken && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCancel}
                      className="cursor-pointer font-display text-xs font-bold uppercase tracking-wider text-clash-danger hover:underline"
                    >
                      Cancel Match
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
