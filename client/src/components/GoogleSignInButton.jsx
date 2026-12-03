import React, { useEffect, useRef } from 'react';

export default function GoogleSignInButton({ onCredential, onError }) {
  const buttonRef = useRef(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!clientId || !buttonRef.current) return undefined;

    let cancelled = false;

    const tryInit = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) {
            onCredential(response.credential);
          } else {
            onError?.('Google Sign-In did not return a credential.');
          }
        }
      });
      buttonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        width: 300,
        text: 'continue_with'
      });
      return true;
    };

    if (!tryInit()) {
      const timer = setInterval(() => {
        if (tryInit()) clearInterval(timer);
      }, 300);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [clientId, onCredential, onError]);

  if (!clientId) {
    return (
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 12,
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px dashed rgba(148, 163, 184, 0.4)',
          fontSize: '0.8rem',
          color: '#cbd5e1',
          textAlign: 'center'
        }}
      >
        Google OAuth ready — set <span className="mono-font">VITE_GOOGLE_CLIENT_ID</span> in{' '}
        <span className="mono-font">.env</span> to enable one-click Google Sign-In.
      </div>
    );
  }

  return <div ref={buttonRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />;
}
