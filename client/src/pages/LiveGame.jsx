import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Navbar } from '../components/Navbar';

const DSA_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node.js)' },
  { id: 'python', label: 'Python 3' },
  { id: 'cpp', label: 'C++ (GCC)' },
  { id: 'java', label: 'Java (OpenJDK)' },
];

function formatTimer(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LiveGame() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [game, setGame] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [dsaDrafts, setDsaDrafts] = useState({});
  const [language, setLanguage] = useState('javascript');
  const [feedback, setFeedback] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [clockMs, setClockMs] = useState(0);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .get(`/matches/${matchId}/state`)
      .then(({ data }) => {
        if (!active) return;
        const st = data.state;
        if (st.status === 'COMPLETED' || st.status === 'CANCELLED') {
          navigate(`/results/${matchId}`, { replace: true });
          return;
        }
        setGame(st);
        const firstUnanswered = st.questions.findIndex((q) => !st.mySubmissions[q.id]);
        if (firstUnanswered >= 0) setCurrentIdx(firstUnanswered);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Could not load game.');
      });

    const joinActiveRoom = () => {
      socket.emit('room:join', { matchId }, (res) => {
        if (!active) return;
        if (res?.ok && res.state?.questions) {
          setGame(res.state);
        }
      });
    };

    const onRoomState = (state) => {
      if (active && state.matchId === matchId && state.questions) {
        setGame(state);
      }
    };

    const onOpponentProgress = (progress) => {
      if (!active) return;
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === progress.userId
              ? {
                  ...p,
                  score: progress.score,
                  correctCount: progress.correctCount,
                  answeredCount: progress.answeredCount,
                  attemptsCount: progress.attemptsCount ?? p.attemptsCount,
                }
              : p,
          ),
        };
      });
    };

    const onAnswerResult = (sub) => {
      if (!active) return;
      setFeedback((prev) => ({ ...prev, [sub.questionId]: sub }));
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          mySubmissions: {
            ...prev.mySubmissions,
            [sub.questionId]: {
              isCorrect: sub.isCorrect,
              points: sub.points,
              timeTakenMs: sub.timeTakenMs,
              attempt: sub.attempt,
            },
          },
        };
      });
    };

    const onPlayerDisconnected = (payload) => {
      if (active && payload.userId !== user.id) setOpponentDisconnected(true);
    };

    const onPlayerReconnected = (payload) => {
      if (active && payload.userId !== user.id) setOpponentDisconnected(false);
    };

    const onGameOver = (result) => {
      if (active && result.matchId === matchId) {
        navigate(`/results/${matchId}`, { replace: true });
      }
    };

    socket.auth = { token };
    socket.on('connect', joinActiveRoom);
    socket.on('room:state', onRoomState);
    socket.on('opponent:progress', onOpponentProgress);
    socket.on('answer:result', onAnswerResult);
    socket.on('player:disconnected', onPlayerDisconnected);
    socket.on('player:reconnected', onPlayerReconnected);
    socket.on('game:over', onGameOver);

    if (socket.connected) {
      joinActiveRoom();
    } else {
      socket.connect();
    }

    return () => {
      active = false;
      socket.off('connect', joinActiveRoom);
      socket.off('room:state', onRoomState);
      socket.off('opponent:progress', onOpponentProgress);
      socket.off('answer:result', onAnswerResult);
      socket.off('player:disconnected', onPlayerDisconnected);
      socket.off('player:reconnected', onPlayerReconnected);
      socket.off('game:over', onGameOver);
    };
  }, [matchId, navigate, token, user.id]);

  useEffect(() => {
    if (!game) return undefined;
    if (game.untimed) {
      const startMs = game.startTime ? new Date(game.startTime).getTime() : Date.now();
      const tick = () => setClockMs(Math.max(0, Date.now() - startMs));
      tick();
      const id = setInterval(tick, 1000);
      return () => clearInterval(id);
    }

    if (!game.endTime) return undefined;
    const endMs = new Date(game.endTime).getTime();
    const tick = () => setClockMs(Math.max(0, endMs - Date.now()));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [game]);

  const currentQuestion = game?.questions?.[currentIdx] || null;
  const currentSub = currentQuestion ? game?.mySubmissions?.[currentQuestion.id] : null;
  const currentFeedback = currentQuestion ? feedback[currentQuestion.id] : null;
  const isLocked = Boolean(currentSub && (!game?.untimed || currentSub.isCorrect));

  const [me, opponent] = useMemo(() => {
    const players = game?.players || [];
    return [players.find((p) => p.id === user.id), players.find((p) => p.id !== user.id)];
  }, [game?.players, user.id]);

  const getDsaCode = (q, lang) => {
    if (!q) return '';
    return dsaDrafts[q.id]?.[lang] ?? q.starterCode?.[lang] ?? '';
  };

  const setDsaCode = (qId, lang, value) => {
    setDsaDrafts((prev) => ({
      ...prev,
      [qId]: {
        ...(prev[qId] || {}),
        [lang]: value,
      },
    }));
  };

  const handleResetDsa = () => {
    if (!currentQuestion) return;
    setDsaCode(currentQuestion.id, language, currentQuestion.starterCode?.[language] ?? '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentQuestion || isLocked || submitting) return;
    const answer = game.untimed ? getDsaCode(currentQuestion, language) : (drafts[currentQuestion.id] ?? '');
    setError('');
    setSubmitting(true);
    socket.emit(
      'answer:submit',
      {
        matchId,
        questionId: currentQuestion.id,
        answer,
        language: game.untimed ? language : undefined,
      },
      (res) => {
        setSubmitting(false);
        if (!res?.ok) {
          setError(res?.error || 'Could not submit answer.');
        }
      },
    );
  };

  if (!game) {
    return (
      <div className="min-h-screen bg-arena-void">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-16 text-center text-clash-green">
          {error ? <p className="text-clash-danger">{error}</p> : 'Loading live match...'}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className={`mx-auto px-4 py-6 sm:px-6 ${game.untimed ? 'max-w-7xl' : 'max-w-5xl'}`}>
        {/* Top Scoreboard HUD */}
        <section className="clip-row grid grid-cols-1 items-center gap-4 border border-arena-line bg-arena-card px-7 py-4 sm:grid-cols-3">
          <PlayerHud player={me} label="You" total={game.totalQuestions} untimed={game.untimed} />
          <div className="text-center">
            <div className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-ink-muted">
              {game.untimed ? 'DSA · NO TIME LIMIT' : game.category.replace('_', ' ')}
            </div>
            <div
              className={`font-mono text-3xl font-bold ${
                !game.untimed && clockMs < 30000
                  ? 'animate-pulse text-clash-danger'
                  : game.untimed
                    ? 'text-clash-gold'
                    : 'text-clash-green'
              }`}
            >
              {formatTimer(clockMs)}
            </div>
          </div>
          <PlayerHud player={opponent} label="Opponent" total={game.totalQuestions} untimed={game.untimed} alignRight />
        </section>

        {opponentDisconnected && (
          <div className="mt-4 rounded-lg border border-clash-gold/40 bg-clash-gold/10 px-4 py-2.5 text-sm text-clash-gold">
            Opponent disconnected — they have 30 seconds to reconnect or they forfeit.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-clash-danger/40 bg-clash-danger/10 px-4 py-2.5 text-sm text-clash-danger">
            {error}
          </div>
        )}

        {/* ========== LEETCODE SPLIT-SCREEN FOR DSA ========== */}
        {game.untimed && currentQuestion ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-2 lg:items-start">
            {/* LEFT PANE: Full Problem, Examples & Constraints */}
            <section className="overflow-hidden rounded-xl border border-arena-line bg-arena-card lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                <div className="clip-ribbon bg-clash-gold px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
                  DSA · Unlimited Tries{currentSub?.attempt ? ` · Attempt #${currentSub.attempt}` : ''}
                </div>
                <span className="font-display text-xs font-bold uppercase tracking-widest text-clash-green">
                  {currentQuestion.difficulty}
                </span>
              </div>

              <div className="space-y-6 p-6">
                <div>
                  <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                    {currentQuestion.title}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{currentQuestion.prompt}</p>
                </div>

                {Array.isArray(currentQuestion.examples) && currentQuestion.examples.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-clash-gold">
                      Examples
                    </h2>
                    {currentQuestion.examples.map((ex, i) => (
                      <div key={i} className="rounded-lg border border-arena-line bg-arena-well p-4 font-mono text-xs leading-relaxed">
                        <div className="mb-2 font-display text-[11px] font-bold uppercase tracking-wider text-ink">
                          Example {i + 1}
                        </div>
                        <div className="text-ink-muted">
                          <span className="font-bold text-ink">Input:</span>{' '}
                          <span className="text-clash-green">{ex.input}</span>
                        </div>
                        <div className="mt-1 text-ink-muted">
                          <span className="font-bold text-ink">Output:</span>{' '}
                          <span className="text-clash-gold">{ex.output}</span>
                        </div>
                        {ex.explanation && (
                          <div className="mt-2 font-sans text-xs text-ink-muted">
                            <span className="font-semibold text-ink">Explanation:</span> {ex.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {Array.isArray(currentQuestion.constraints) && currentQuestion.constraints.length > 0 && (
                  <div>
                    <h2 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-clash-green">
                      Constraints
                    </h2>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-ink-muted">
                      {currentQuestion.constraints.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentQuestion.code && !currentQuestion.examples?.length && (
                  <pre className="overflow-x-auto rounded-lg border border-arena-line bg-arena-well p-4 font-mono text-xs leading-relaxed text-clash-green">
                    <code>{currentQuestion.code}</code>
                  </pre>
                )}
              </div>
            </section>

            {/* RIGHT PANE: Pre-filled Function Editor + Run & Submit */}
            <section className="flex flex-col overflow-hidden rounded-xl border border-arena-line bg-arena-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-arena-line bg-arena-well px-4 py-3">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="rounded-lg border border-arena-line bg-arena-card px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-clash-gold outline-none focus:border-clash-green"
                >
                  {DSA_LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleResetDsa}
                  className="cursor-pointer font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted transition hover:text-clash-green"
                >
                  Reset Code
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 p-4">
                <textarea
                  id="answer"
                  rows={16}
                  spellCheck={false}
                  disabled={isLocked}
                  value={getDsaCode(currentQuestion, language)}
                  onChange={(e) => setDsaCode(currentQuestion.id, language, e.target.value)}
                  className="min-h-[360px] w-full flex-1 resize-y rounded-lg border border-arena-line bg-arena-well p-4 font-mono text-sm leading-relaxed text-ink outline-none transition focus:border-clash-green disabled:opacity-60"
                />

                {currentSub && (
                  <div
                    className={`rounded-lg border px-4 py-3 font-mono text-xs leading-relaxed ${
                      currentSub.isCorrect
                        ? 'border-clash-green/50 bg-clash-green/10 text-clash-green'
                        : 'border-clash-danger/50 bg-clash-danger/10 text-clash-danger'
                    }`}
                  >
                    {currentSub.isCorrect
                      ? `✓ Accepted! +${currentSub.points} pts`
                      : `✗ Attempt #${currentSub.attempt} failed — try again!`}
                    {currentFeedback?.message ? ` · ${currentFeedback.message}` : ''}
                  </div>
                )}

                {!isLocked && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-ink-muted">
                      Write your logic inside the function and return the answer.
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-gold shrink-0 cursor-pointer px-7 py-2.5 text-xs"
                    >
                      {submitting ? 'Running Tests...' : 'Run & Submit'}
                    </button>
                  </div>
                )}
              </form>
            </section>
          </div>
        ) : (
          /* ========== STANDARD LAYOUT FOR DEBUGGING / OUTPUT / SQL ========== */
          <>
            {game.questions.length > 1 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {game.questions.map((q, idx) => {
                  const sub = game.mySubmissions[q.id];
                  const active = idx === currentIdx;
                  let style = 'border-arena-line bg-arena-card text-ink-muted hover:border-ink-muted/50';
                  if (sub?.isCorrect) style = 'border-clash-green/60 bg-clash-green/15 text-clash-green';
                  else if (sub && !sub.isCorrect) style = 'border-clash-danger/60 bg-clash-danger/15 text-clash-danger';
                  if (active) style += ' ring-2 ring-clash-green';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`clip-btn-sm cursor-pointer border px-5 py-2 font-display text-xs font-bold uppercase tracking-wider transition ${style}`}
                    >
                      Q{idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQuestion && (
              <section className="mt-4 overflow-hidden rounded-xl border border-arena-line bg-arena-card">
                <div className="flex items-center justify-between pr-6">
                  <div className="clip-ribbon bg-clash-green px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-arena-void">
                    Question {currentIdx + 1} / {game.questions.length}
                  </div>
                  <span className="font-display text-xs font-bold uppercase tracking-widest text-clash-gold">
                    {currentQuestion.difficulty}
                  </span>
                </div>

                <div className="p-6">
                  <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                    {currentQuestion.title}
                  </h1>
                  <p className="mt-2 text-sm text-ink-muted">{currentQuestion.prompt}</p>

                  <pre className="mt-4 overflow-x-auto rounded-lg border border-arena-line bg-arena-well p-4 font-mono text-sm leading-relaxed text-clash-green">
                    <code>{currentQuestion.code}</code>
                  </pre>

                  {currentQuestion.buggyLine && (
                    <div className="mt-3 rounded-lg border border-clash-gold/35 bg-clash-gold/10 px-3 py-2 text-xs text-clash-gold">
                      <span className="font-display font-bold uppercase tracking-wider">Buggy line:</span>{' '}
                      <code className="ml-1 font-mono text-ink">{currentQuestion.buggyLine}</code>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="mt-5 space-y-3">
                    <label htmlFor="answer" className="block font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      Your Answer
                    </label>
                    <textarea
                      id="answer"
                      rows={game.category === 'DEBUGGING' ? 2 : 4}
                      disabled={isLocked}
                      value={drafts[currentQuestion.id] ?? (currentQuestion.buggyLine || '')}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                      }
                      placeholder={
                        game.category === 'SQL'
                          ? 'SELECT ...'
                          : game.category === 'OUTPUT_PREDICTION'
                            ? 'Type exact output...'
                            : 'Enter the fixed line...'
                      }
                      className="w-full rounded-lg border border-arena-line bg-arena-well p-3.5 font-mono text-sm text-ink outline-none transition focus:border-clash-green disabled:opacity-60"
                    />

                    {currentSub ? (
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm font-semibold ${
                          currentSub.isCorrect
                            ? 'border-clash-green/50 bg-clash-green/10 text-clash-green'
                            : 'border-clash-danger/50 bg-clash-danger/10 text-clash-danger'
                        }`}
                      >
                        <span>
                          {currentSub.isCorrect
                            ? `Correct! +${currentSub.points} pts`
                            : 'Incorrect — 0 pts'}
                          {currentFeedback?.message ? ` · ${currentFeedback.message}` : ''}
                        </span>
                        {currentIdx < game.questions.length - 1 && (
                          <button
                            type="button"
                            onClick={() => setCurrentIdx((i) => i + 1)}
                            className="btn-primary cursor-pointer px-4 py-1.5 text-xs"
                          >
                            Next Question
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary cursor-pointer px-7 py-2.5 text-xs"
                      >
                        {submitting ? 'Checking...' : 'Submit Answer'}
                      </button>
                    )}
                  </form>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function PlayerHud({ player, label, total, untimed, alignRight = false }) {
  if (!player) return <div />;
  return (
    <div className={`flex items-center gap-3 ${alignRight ? 'sm:flex-row-reverse sm:text-right' : ''}`}>
      <Avatar id={player.avatar} size="md" />
      <div className="min-w-0">
        <div className="truncate font-display text-sm font-bold uppercase text-ink">
          {player.displayName} <span className="text-[10px] font-normal text-ink-muted">({label})</span>
        </div>
        <div className="text-xs text-ink-muted">
          {untimed ? (
            <>
              <span className="font-display font-bold text-clash-gold">{player.attemptsCount || 0} TRIES</span> ·{' '}
              {player.correctCount > 0 ? 'SOLVED' : 'SOLVING'}
            </>
          ) : (
            <>
              <span className="font-display font-bold text-clash-gold">{player.score} PTS</span> · {player.answeredCount}/{total}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
