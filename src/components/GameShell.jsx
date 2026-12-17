import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { emitFeedback } from '../utils/fluidMotion';

export function GameShell({ title, subtitle, index = '01', size = 'sm', rightSlot, children }) {
  return (
    <section className={`gs-cabinet gs-size-${size}`}>
      <span className="gs-tick tl">-</span>
      <span className="gs-tick tr">-</span>
      <span className="gs-tick bl">-</span>
      <span className="gs-tick br">-</span>

      <header className="gs-header">
        <div className="gs-header-left">
          <span className="gs-index">{index}</span>
          <div>
            <h1 className="gs-title">{title}</h1>
            {subtitle && <p className="gs-subtitle">{subtitle}</p>}
          </div>
        </div>
        {rightSlot && <div className="gs-header-right">{rightSlot}</div>}
      </header>

      <div className="gs-body">{children}</div>
    </section>
  );
}

export function GameMenuCard({ icon: Icon, title, subtitle, onClick, accent = '#94b5c4' }) {
  return (
    <button
      type="button"
      onClick={() => {
        emitFeedback('tap');
        onClick?.();
      }}
      className="gs-menu-card"
    >
      <span className="gs-menu-icon" style={{ borderColor: `${accent}55` }}>
        <Icon size={22} strokeWidth={1.9} color={accent} />
      </span>
      <span className="gs-menu-text">
        <span className="gs-menu-title">{title}</span>
        <span className="gs-menu-sub">{subtitle}</span>
      </span>
      <span className="gs-menu-arrow">→</span>
    </button>
  );
}

export function GameBackLink({ to = '/', label = 'Back to Nexus' }) {
  return (
    <Link to={to} onPointerDown={() => emitFeedback('tap')} className="gs-back-link">
      <ArrowLeft size={14} />
      <span>{label}</span>
    </Link>
  );
}

export function GameActionBar({ onMenu, onRestart, restartLabel = 'Restart', restartVariant = 'amber' }) {
  return (
    <div className="gs-action-bar">
      <button
        type="button"
        onClick={() => {
          emitFeedback('tap');
          onMenu?.();
        }}
        className="gs-btn gs-btn-secondary"
      >
        <ArrowLeft size={15} />
        <span>Menu</span>
      </button>
      <button
        type="button"
        onClick={() => {
          emitFeedback('tap');
          onRestart?.();
        }}
        className={`gs-btn ${restartVariant === 'steel' ? 'gs-btn-steel' : 'gs-btn-amber'}`}
      >
        <RefreshCw size={15} />
        <span>{restartLabel}</span>
      </button>
    </div>
  );
}

export function GameLeaderboard({ title = 'Hall of Fame', isLoading, entries = [], emptyText = 'No scores recorded yet.', onBack, renderScore }) {
  return (
    <div className="gs-lb">
      <div className="gs-lb-head">
        <button
          type="button"
          onClick={() => {
            emitFeedback('tap');
            onBack?.();
          }}
          className="gs-btn gs-btn-secondary"
          style={{ height: 34, padding: '0 12px', flex: 'none' }}
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>
        <h3 className="gs-lb-title">{title}</h3>
      </div>

      {isLoading ? (
        <div className="gs-lb-empty">Fetching paddock data...</div>
      ) : entries.length === 0 ? (
        <div className="gs-lb-empty">{emptyText}</div>
      ) : (
        <div className="gs-lb-list">
          {entries.map((player, index) => (
            <div key={player.id || `${player.displayName}-${index}`} className={`gs-lb-row ${index === 0 ? 'is-first' : ''}`}>
              <div className="gs-lb-player">
                <span className={`gs-lb-rank ${index === 0 ? 'is-first' : ''}`}>{index + 1}</span>
                {player.photoURL && (
                  <img
                    src={player.photoURL}
                    alt={player.displayName || 'Player'}
                    referrerPolicy="no-referrer"
                    className="gs-lb-avatar"
                  />
                )}
                <div className="gs-lb-name">{player.displayName || 'Unknown'}</div>
              </div>
              <div className="gs-lb-score">{renderScore(player)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
