import React, { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { emitFeedback } from '../utils/fluidMotion';

export default function AuthBarButton() {
  const { user, authReady, loginWithGoogle, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  if (!authReady) return null;

  const handleLogin = async () => {
    if (busy) return;
    emitFeedback('tap');
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Login failed:', err);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (busy) return;
    emitFeedback('tap');
    setBusy(true);
    try {
      await logout();
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <button
        type="button"
        onClick={handleLogin}
        disabled={busy}
        className="adhoc-auth-btn"
        title="Sign in with Google to sync scores across all games"
      >
        <LogIn size={14} strokeWidth={2.2} />
        <span>{busy ? '...' : 'LOGIN'}</span>
      </button>
    );
  }

  return (
    <div className="adhoc-auth-pill" title={`Signed in as ${user.displayName || 'Player'}`}>
      {user.photoURL && (
        <img
          src={user.photoURL}
          alt={user.displayName || 'User'}
          referrerPolicy="no-referrer"
          className="adhoc-auth-avatar"
        />
      )}
      <span className="adhoc-auth-name">
        {(user.displayName || 'Player').split(' ')[0]}
      </span>
      <button
        type="button"
        onClick={handleLogout}
        disabled={busy}
        className="adhoc-auth-logout"
        title="Sign out"
        aria-label="Sign out"
      >
        <LogOut size={13} strokeWidth={2} />
      </button>
    </div>
  );
}
