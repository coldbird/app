"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Global error boundary — outermost catch for catastrophic failures.
 * This renders OUTSIDE the root layout, so no Tailwind/ThemeProvider is available.
 * Uses inline styles only. Reports to Sentry. Bird-themed because we're coldBirds.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>500 — Internal Bird Malfunction | coldBirds</title>
        <style>{`
          @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
          @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
          * { margin:0; padding:0; box-sizing:border-box; }
          body {
            font-family: system-ui, -apple-system, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #fafafa;
            color: #1a1a1a;
            overflow: hidden;
            position: relative;
          }
          @media (prefers-color-scheme: dark) {
            body { background: #0a0a0a; color: #fafafa; }
            .cloud { opacity: 0.06; }
            .code-bg { color: rgba(255,255,255,0.04); }
            .btn-outline { border-color: #333; color: #ccc; }
            .btn-outline:hover { background: #222; }
            .btn-primary { background: #e5e5e5; color: #0a0a0a; }
            .btn-primary:hover { background: #d4d4d4; }
            .desc { color: #888; }
            .quote { color: #666; }
          }
          .scene { position:relative; z-index:1; display:flex; flex-direction:column; align-items:center; text-align:center; padding:2rem; max-width:480px; }
          .cloud { position:absolute; opacity:0.12; }
          .code-bg { position:absolute; font-size:14rem; font-weight:900; letter-spacing:-0.05em; color:rgba(0,0,0,0.04); user-select:none; pointer-events:none; }
          .birds { display:flex; gap:12px; margin-bottom:2rem; }
          .bird { animation: bounce 2s ease-in-out infinite; }
          h1 { font-size:2rem; font-weight:800; letter-spacing:-0.02em; margin-bottom:0.5rem; }
          .desc { font-size:1rem; color:#666; margin-bottom:0.5rem; max-width:380px; }
          .quote { font-size:0.875rem; font-style:italic; color:#999; margin-bottom:2rem; }
          .actions { display:flex; gap:0.75rem; }
          .btn { display:inline-flex; align-items:center; gap:0.5rem; padding:0.625rem 1.25rem; border-radius:0.5rem; font-size:0.875rem; font-weight:500; cursor:pointer; transition:all 0.15s; border:1px solid transparent; text-decoration:none; }
          .btn-outline { background:transparent; border-color:#e0e0e0; color:#333; }
          .btn-outline:hover { background:#f5f5f5; }
          .btn-primary { background:#1a1a1a; color:#fafafa; }
          .btn-primary:hover { background:#333; }
        `}</style>
      </head>
      <body>
        {/* Cloud decorations */}
        <svg className="cloud" style={{top:"8%",left:"5%",width:160,animation:"float 6s ease-in-out infinite"}} viewBox="0 0 120 50"><ellipse cx="60" cy="32" rx="50" ry="16" fill="currentColor"/><ellipse cx="36" cy="22" rx="24" ry="18" fill="currentColor"/><ellipse cx="76" cy="20" rx="28" ry="20" fill="currentColor"/></svg>
        <svg className="cloud" style={{top:"15%",right:"10%",width:130,animation:"float 8s ease-in-out infinite 1s"}} viewBox="0 0 120 50"><ellipse cx="60" cy="32" rx="50" ry="16" fill="currentColor"/><ellipse cx="36" cy="22" rx="24" ry="18" fill="currentColor"/><ellipse cx="76" cy="20" rx="28" ry="20" fill="currentColor"/></svg>

        {/* Giant status code watermark */}
        <span className="code-bg">500</span>

        <div className="scene">
          {/* Row of panicking birds */}
          <div className="birds">
            {[0, 1, 2, 3, 4].map((i) => (
              <svg
                key={i}
                className="bird"
                style={{ animationDelay: `${i * 0.15}s`, width: 56, height: 56, transform: i % 2 === 1 ? "scaleX(-1)" : undefined }}
                viewBox="0 0 80 80"
                fill="none"
              >
                <ellipse cx="40" cy="48" rx="22" ry="20" fill="#333" fillOpacity={0.8} />
                <ellipse cx="40" cy="54" rx="14" ry="13" fill="#f5f5f5" fillOpacity={0.9} />
                <circle cx="40" cy="26" r="14" fill="#333" fillOpacity={0.8} />
                <circle cx="34" cy="24" r="3" fill="#f5f5f5" />
                <circle cx="35" cy="23" r="1.2" fill="#1a1a1a" />
                <circle cx="46" cy="24" r="3" fill="#f5f5f5" />
                <circle cx="47" cy="23" r="1.2" fill="#1a1a1a" />
                <polygon points="38,30 42,30 40,36" fill="#f59e0b" />
                <ellipse cx="18" cy="46" rx="8" ry="14" fill="#333" fillOpacity={0.5} transform="rotate(-10 18 46)" />
                <ellipse cx="62" cy="46" rx="8" ry="14" fill="#333" fillOpacity={0.5} transform="rotate(10 62 46)" />
                <line x1="32" y1="66" x2="28" y2="76" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
                <line x1="48" y1="66" x2="52" y2="76" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
                <path d="M26 32 Q40 40 54 32" stroke="#ef4444" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M54 32 Q58 38 56 44" stroke="#ef4444" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            ))}
          </div>

          <h1>Internal Bird Malfunction</h1>
          <p className="desc">
            Something broke inside the nest. Our engineering birds are panicking (professionally).
          </p>
          <p className="quote">
            — The Birds 🐦 &quot;WHO TOUCHED THE SERVER?!&quot;
          </p>

          <div className="actions">
            <button type="button" className="btn btn-outline" onClick={() => reset()}>
              ↻ Try Again
            </button>
            <a href="/dashboard" className="btn btn-primary">
              🏠 Back to Nest
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
