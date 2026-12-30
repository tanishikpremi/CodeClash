import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Profile } from './pages/Profile';
import { ChallengeFriend } from './pages/ChallengeFriend';
import { AcceptInvite } from './pages/AcceptInvite';
import { GameLobby } from './pages/GameLobby';
import { LiveGame } from './pages/LiveGame';
import { MatchResults } from './pages/MatchResults';
import { Matchmaking } from './pages/Matchmaking';
import { Leaderboard } from './pages/Leaderboard';

function NotFound() {
  return (
    <div className="min-h-screen bg-arena-void">
      <Navbar />
      <main className="flex min-h-[calc(100vh-4.5rem)] flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-7xl font-extrabold text-clash-green">404</h1>
        <p className="mt-2 text-ink-muted">That arena room or page does not exist.</p>
        <Link to="/" className="btn-primary mt-6 px-6 py-2.5 text-xs">
          Back Home
        </Link>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/challenge"
            element={
              <ProtectedRoute>
                <ChallengeFriend />
              </ProtectedRoute>
            }
          />
          <Route
            path="/invite/:token"
            element={
              <ProtectedRoute>
                <AcceptInvite />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lobby/:matchId"
            element={
              <ProtectedRoute>
                <GameLobby />
              </ProtectedRoute>
            }
          />
          <Route
            path="/game/:matchId"
            element={
              <ProtectedRoute>
                <LiveGame />
              </ProtectedRoute>
            }
          />
          <Route
            path="/results/:matchId"
            element={
              <ProtectedRoute>
                <MatchResults />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matchmaking"
            element={
              <ProtectedRoute>
                <Matchmaking />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
