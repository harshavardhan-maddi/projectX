import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight } from 'lucide-react';

/** How long the celebration stays before moving on by itself */
const DURATION_MS = 4500;

const CONFETTI_COLORS = ['#C94A4A', '#F97316', '#EC4899', '#FACC15', '#10B981'];

/**
 * Shown after an innovation is published: a card with the ProjectX logo and a tick
 * mark that draws itself, a small confetti pop, the title and "All the best".
 * Tap, Esc or the button to continue.
 */
export const PublishCelebration: React.FC<{ title: string; name: string; onDone: () => void }> = ({ title, name, onDone }) => {
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    const t = setTimeout(finish, DURATION_MS);
    const key = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter') && finish();
    window.addEventListener('keydown', key);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A small burst around the logo
  const confetti = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
        const dist = 70 + Math.random() * 60;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 10,
          r: Math.round(Math.random() * 360),
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          size: 5 + Math.random() * 4,
          round: i % 3 === 0,
          delay: 0.45 + Math.random() * 0.15,
        };
      }),
    [],
  );

  const firstName = name.trim().split(/\s+/)[0] || name;

  return createPortal(
    <div className="pxc-root" role="dialog" aria-modal="true" aria-label={`Published ${title}. All the best, ${firstName}!`} onClick={finish}>
      <style>{CSS}</style>
      <div className="pxc-card" onClick={(e) => e.stopPropagation()}>
        <div className="pxc-badge" aria-hidden>
          <span className="pxc-pulse" />
          <img src="/logo.svg" alt="" className="pxc-logo" draggable={false} />
          <span className="pxc-tick">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          {confetti.map((c, i) => (
            <i
              key={i}
              style={
                {
                  width: c.size,
                  height: c.round ? c.size : c.size * 1.6,
                  background: c.color,
                  borderRadius: c.round ? '50%' : 2,
                  animationDelay: `${c.delay}s`,
                  '--x': `${c.x}px`,
                  '--y': `${c.y}px`,
                  '--r': `${c.r}deg`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <p className="pxc-kicker">Published successfully</p>
        <h2 className="pxc-title">{title}</h2>
        <p className="pxc-wish">
          All the best, <strong>{firstName}</strong>!
        </p>

        <button type="button" className="pxc-btn" onClick={finish}>
          View your innovation <ArrowRight className="w-4 h-4" />
        </button>
        <div className="pxc-bar" aria-hidden>
          <span style={{ animationDuration: `${DURATION_MS}ms` }} />
        </div>
      </div>
    </div>,
    document.body,
  );
};

const CSS = `
.pxc-root{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(15,15,15,.45);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);cursor:pointer;
  animation:pxc-in .25s ease-out both}
@keyframes pxc-in{from{opacity:0}}
.pxc-card{position:relative;width:100%;max-width:380px;background:#fff;border-radius:24px;padding:32px 24px 20px;text-align:center;
  cursor:default;box-shadow:0 24px 60px rgba(0,0,0,.25);animation:pxc-pop .45s cubic-bezier(.2,.9,.3,1.25) both}
@keyframes pxc-pop{from{opacity:0;transform:translateY(16px) scale(.92)}}

.pxc-badge{position:relative;width:84px;height:84px;margin:0 auto 18px}
.pxc-logo{width:84px;height:84px;border-radius:22px;box-shadow:0 10px 24px rgba(201,74,74,.3);
  animation:pxc-logo .5s .1s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes pxc-logo{from{transform:scale(.5) rotate(-8deg);opacity:0}}
.pxc-pulse{position:absolute;inset:0;border-radius:24px;border:3px solid #10B981;opacity:0;animation:pxc-pulse 1s .55s ease-out}
@keyframes pxc-pulse{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.6)}}
.pxc-tick{position:absolute;right:-8px;bottom:-8px;width:34px;height:34px;border-radius:50%;background:#10B981;
  border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(16,185,129,.4);
  animation:pxc-tickpop .35s .4s cubic-bezier(.2,.9,.3,1.5) both}
@keyframes pxc-tickpop{from{transform:scale(0)}}
.pxc-tick svg{width:20px;height:20px}
.pxc-tick path{stroke-dasharray:24;stroke-dashoffset:24;animation:pxc-draw .35s .6s ease-out forwards}
@keyframes pxc-draw{to{stroke-dashoffset:0}}
.pxc-badge i{position:absolute;left:50%;top:50%;opacity:0;pointer-events:none;
  animation:pxc-burst .9s cubic-bezier(.2,.7,.4,1) forwards}
@keyframes pxc-burst{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}
  70%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y) + 18px)) rotate(var(--r)) scale(1)}}

.pxc-kicker{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#10B981;
  animation:pxc-up .4s .5s ease-out both}
.pxc-title{margin:6px 0 4px;font-family:'Plus Jakarta Sans',Inter,sans-serif;font-size:21px;line-height:1.25;font-weight:800;
  color:#0F0F0F;overflow-wrap:anywhere;animation:pxc-up .4s .6s ease-out both}
.pxc-wish{font-size:15px;color:#525252;animation:pxc-up .4s .7s ease-out both}
.pxc-wish strong{color:#C94A4A}
@keyframes pxc-up{from{opacity:0;transform:translateY(8px)}}
.pxc-btn{margin-top:20px;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;
  border-radius:12px;border:0;cursor:pointer;font-weight:700;font-size:14px;color:#fff;background:#C94A4A;
  animation:pxc-up .4s .8s ease-out both}
.pxc-btn:hover{background:#B03E3E}
.pxc-bar{height:3px;margin:14px auto 0;width:96px;border-radius:3px;background:#F5F5F5;overflow:hidden}
.pxc-bar span{display:block;height:100%;background:#F6CFCF;transform-origin:left;animation:pxc-bar linear forwards}
@keyframes pxc-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}

@media (prefers-reduced-motion:reduce){
  .pxc-root *,.pxc-root{animation-duration:.01ms!important;animation-delay:0s!important}
  .pxc-badge i,.pxc-pulse{display:none}}
`;
