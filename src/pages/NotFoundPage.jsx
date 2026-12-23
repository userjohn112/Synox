import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from '../components/common/Logo';

/**
 * Catch-all route.
 *
 * The router had no `path="*"` entry, so any address that did not match a
 * route — a typo, an old bookmark, one of the footer links to a page that was
 * never built — rendered a completely blank white document: no branding, no
 * message, and no way back other than the browser's Back button.
 */
const NotFoundPage = () => {
  const location = useLocation();

  useEffect(() => {
    document.body.className = '';
    document.title = 'Page not found — Synox International Banking & Trade';
    return () => {
      document.title = 'Synox International Banking & Trade';
    };
  }, []);

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '40px 20px',
        background: 'linear-gradient(135deg, #001a45 0%, #002d72 100%)',
        color: '#fff',
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif"
      }}
    >
      <div style={{ marginBottom: '40px' }}>
        <Logo variant="light" size="large" />
      </div>

      <p
        style={{
          margin: 0,
          fontSize: '0.78rem',
          fontWeight: 700,
          letterSpacing: '2px',
          textTransform: 'uppercase',
          color: '#c5a572'
        }}
      >
        Error 404
      </p>

      <h1
        style={{
          margin: '12px 0 16px',
          fontSize: 'clamp(1.75rem, 5vw, 2.75rem)',
          fontWeight: 700,
          letterSpacing: '-0.5px',
          color: '#fff'
        }}
      >
        We couldn&rsquo;t find that page
      </h1>

      <p
        style={{
          maxWidth: '480px',
          margin: '0 0 8px',
          fontSize: '1.05rem',
          lineHeight: 1.6,
          color: 'rgba(255, 255, 255, 0.82)'
        }}
      >
        The page you were looking for may have moved, or the link you followed
        may be out of date.
      </p>

      <p
        className="font-monospace"
        style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '32px' }}
      >
        {location.pathname}
      </p>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 32px',
            borderRadius: '50px',
            fontWeight: 700,
            textDecoration: 'none',
            background: '#c5a572',
            color: '#001a45'
          }}
        >
          <i className="fa-solid fa-house" aria-hidden="true"></i> Back to home
        </Link>
        <Link
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 32px',
            borderRadius: '50px',
            fontWeight: 700,
            textDecoration: 'none',
            border: '2px solid rgba(255, 255, 255, 0.5)',
            color: '#fff'
          }}
        >
          <i className="fa-solid fa-lock" aria-hidden="true"></i> Sign in
        </Link>
      </div>
    </main>
  );
};

export default NotFoundPage;
