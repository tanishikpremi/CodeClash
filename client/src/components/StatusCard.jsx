const DOT_STYLES = {
  connected: 'bg-clash-green',
  ok: 'bg-clash-green',
  degraded: 'bg-clash-gold',
  checking: 'bg-clash-gold animate-pulse',
  not_configured: 'bg-clash-gold',
  disconnected: 'bg-clash-danger',
};

const TEXT_STYLES = {
  connected: 'text-clash-green',
  ok: 'text-clash-green',
  degraded: 'text-clash-gold',
  checking: 'text-clash-gold',
  not_configured: 'text-clash-gold',
  disconnected: 'text-clash-danger',
};

export function StatusCard({ label, status, detail }) {
  const dot = DOT_STYLES[status] || DOT_STYLES.disconnected;
  const text = TEXT_STYLES[status] || TEXT_STYLES.disconnected;

  return (
    <div className="clip-row flex flex-col justify-between gap-2 border border-arena-line bg-arena-card px-7 py-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
        <div>
          <div className="font-display text-sm font-bold uppercase tracking-wider text-ink">
            {label}
          </div>
          {detail && <p className="text-xs text-ink-muted">{detail}</p>}
        </div>
      </div>
      <span className={`font-display text-xs font-bold uppercase tracking-[0.14em] ${text}`}>
        {status.replace('_', ' ')}
      </span>
    </div>
  );
}
