import React, { useEffect } from 'react';

/**
 * Non-blocking confirmation banner.
 *
 * Replaces window.alert(), which froze the page, stole keyboard focus, showed
 * the origin ("localhost:5173 says…") above the message, and looked nothing
 * like the rest of the product.
 *
 * Renders in the ARIA live region so the message is announced without moving
 * focus, and clears itself after `duration` ms.
 */
const TONES = {
  success: { bg: '#eefaf2', border: '#bfe5cd', bar: '#198754', text: '#0b4f2c', icon: 'fa-circle-check' },
  error:   { bg: '#fdf2f2', border: '#f5c2c7', bar: '#a4161a', text: '#7d1416', icon: 'fa-circle-exclamation' },
  info:    { bg: '#eef3fb', border: '#c3d4ee', bar: '#002d72', text: '#002d72', icon: 'fa-circle-info' }
};

const Toast = ({ message, tone = 'success', onDismiss, duration = 5000 }) => {
  useEffect(() => {
    if (!message || !onDismiss) return undefined;
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [message, onDismiss, duration]);

  if (!message) return null;

  const t = TONES[tone] || TONES.info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className="d-flex align-items-start gap-3 mb-4"
      style={{
        background: t.bg,
        border: `1px solid ${t.border}`,
        borderLeft: `4px solid ${t.bar}`,
        borderRadius: '12px',
        color: t.text,
        padding: '14px 16px',
        fontSize: '0.9rem',
        lineHeight: 1.45
      }}
    >
      <i className={`fas ${t.icon} mt-1`} style={{ color: t.bar }} aria-hidden="true"></i>
      <span className="flex-grow-1 fw-semibold">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="btn p-0 border-0 bg-transparent flex-shrink-0"
          style={{ color: t.text, opacity: 0.6, width: '24px', height: '24px' }}
        >
          <i className="fas fa-xmark" aria-hidden="true"></i>
        </button>
      )}
    </div>
  );
};

export default Toast;
