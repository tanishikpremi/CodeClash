import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path) =>
    `font-display text-xs font-bold uppercase tracking-[0.12em] transition sm:text-[13px] ${
      location.pathname === path
        ? 'text-clash-green'
        : 'text-ink-muted hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-arena-line/80 bg-arena-void/95 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
          <span className="clip-btn-sm inline-flex h-8 w-8 items-center justify-center bg-clash-green font-display text-sm font-extrabold text-arena-void">
            &lt;/&gt;
          </span>
          <span className="font-display text-xl font-extrabold tracking-wider text-ink">
            CODE<span className="text-clash-green">CLASH</span>
          </span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6">
          <Link to="/" className={navLinkClass('/')}>
            Home
          </Link>
          <Link to="/leaderboard" className={navLinkClass('/leaderboard')}>
            Leaderboard
          </Link>
          {user ? (
            <>
              <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                Arena
              </Link>
              <Link to="/profile" className={`hidden sm:inline-block ${navLinkClass('/profile')}`}>
                Profile
              </Link>
              <div className="flex items-center gap-3 border-l border-arena-line pl-4">
                <Link to="/profile" className="hidden items-center gap-2 md:flex">
                  <Avatar id={user.avatar} size="sm" />
                  <span className="font-display text-xs font-bold uppercase tracking-wide text-ink">
                    {user.displayName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-ghost cursor-pointer px-4 py-1.5 text-[11px]"
                >
                  Log out
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className={navLinkClass('/login')}>
                Sign in
              </Link>
              <Link to="/register" className="btn-primary px-5 py-2 text-[11px]">
                Join Arena
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
