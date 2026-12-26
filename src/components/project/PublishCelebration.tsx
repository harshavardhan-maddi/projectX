import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight } from 'lucide-react';

/** How long the celebration plays before moving on by itself */
const DURATION_MS = 7000;

const CONFETTI_COLORS = ['#C94A4A', '#F97316', '#EC4899', '#FACC15', '#FFFFFF', '#F6CFCF'];

/**
 * Full-screen 3D celebration after an innovation is published: a spinning ProjectX
 * cube flies in from deep space, orbit rings circle it, a shockwave and 3D confetti
 * burst, and the title tilts in. Pure CSS 3D. Tap, Esc or the button to continue.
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
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', key);
      document.body.style.overflow = overflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confetti = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        delay: 1.15 + Math.random() * 1.6,
        dur: 2.6 + Math.random() * 2.2,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 6 + Math.random() * 7,
        h: 10 + Math.random() * 10,
        drift: (Math.random() - 0.5) * 220,
        z: Math.round((Math.random() - 0.5) * 600),
        spinX: 360 + Math.round(Math.random() * 1080),
        spinY: 360 + Math.round(Math.random() * 1080),
        round: i % 4 === 0,
      })),
    [],
  );
  const stars = useMemo(
    () => Array.from({ length: 60 }, () => ({ x: Math.random() * 100, y: Math.random() * 100, s: Math.random() * 2 + 0.6, d: Math.random() * 3 })),
    [],
  );

  const firstName = name.trim().split(/\s+/)[0] || name;
  const faces = ['front', 'back', 'right', 'left', 'top', 'bottom'];

  return createPortal(
    <div
      className="pxc-root"
      role="dialog"
      aria-modal="true"
      aria-label={`Published ${title}. All the best, ${firstName}!`}
      onClick={finish}
    >
      <style>{CSS}</style>

      <div className="pxc-stars" aria-hidden>
        {stars.map((s, i) => (
          <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
        ))}
      </div>
      <div className="pxc-glow" aria-hidden />

      <div className="pxc-stage" aria-hidden>
        <div className="pxc-scene">
          <div className="pxc-shock" />
          <div className="pxc-shock pxc-shock2" />
          <div className="pxc-orbit pxc-orbit1">
            <div className="pxc-ring"><i /><i /></div>
          </div>
          <div className="pxc-orbit pxc-orbit2">
            <div className="pxc-ring"><i /><i /><i /></div>
          </div>
          <div className="pxc-fly">
            <div className="pxc-cube">
              {faces.map((f) => (
                <div key={f} className={`pxc-face pxc-${f}`}>
                  <img src="/logo.svg" alt="" draggable={false} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="pxc-confetti" aria-hidden>
        {confetti.map((c, i) => (
          <span
            key={i}
            style={
              {
                left: `${c.left}%`,
                width: c.w,
                height: c.round ? c.w : c.h,
                background: c.color,
                borderRadius: c.round ? '50%' : 2,
                animationDelay: `${c.delay}s`,
                animationDuration: `${c.dur}s`,
                '--drift': `${c.drift}px`,
                '--z': `${c.z}px`,
                '--sx': `${c.spinX}deg`,
                '--sy': `${c.spinY}deg`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="pxc-text">
        <p className="pxc-kicker">Published</p>
        <h2 className="pxc-title">
          <span>“{title}”</span>
        </h2>
        <p className="pxc-wish">
          All the best, <strong>{firstName}</strong>!
        </p>
        <button
          type="button"
          className="pxc-btn"
          onClick={(e) => {
            e.stopPropagation();
            finish();
          }}
        >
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
.pxc-root{position:fixed;inset:0;z-index:9999;overflow:hidden;cursor:pointer;color:#fff;
  background:radial-gradient(120% 90% at 50% 40%,#2a0f12 0%,#120708 45%,#050304 100%);
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  animation:pxc-in .35s ease-out both;font-family:'Plus Jakarta Sans',Inter,system-ui,sans-serif}
@keyframes pxc-in{from{opacity:0}to{opacity:1}}

.pxc-stars span{position:absolute;border-radius:50%;background:#fff;opacity:.5;animation:pxc-twinkle 2.4s ease-in-out infinite}
@keyframes pxc-twinkle{50%{opacity:.08}}
.pxc-glow{position:absolute;left:50%;top:38%;width:70vmin;height:70vmin;transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(circle,rgba(201,74,74,.55) 0%,rgba(249,115,22,.18) 40%,transparent 70%);
  filter:blur(10px);opacity:0;animation:pxc-glow 1.2s 1s ease-out forwards}
@keyframes pxc-glow{to{opacity:1}}

.pxc-stage{position:relative;width:260px;height:260px;perspective:900px;margin-top:-4vh}
.pxc-scene{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(-14deg);
  animation:pxc-sway 6s 2.2s ease-in-out infinite}
@keyframes pxc-sway{0%,100%{transform:rotateX(-14deg) rotateY(0)}50%{transform:rotateX(-6deg) rotateY(14deg)}}

/* The cube flies in from deep space, overshoots and lands */
.pxc-fly{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;
  animation:pxc-fly 1.25s cubic-bezier(.2,.9,.25,1.15) both}
@keyframes pxc-fly{
  0%{transform:translate3d(0,40px,-2600px) rotateX(540deg) rotateY(720deg) scale(.2)}
  80%{transform:translate3d(0,-14px,60px) rotateX(-8deg) rotateY(-12deg) scale(1)}
  100%{transform:translate3d(0,0,0) rotateX(0) rotateY(0) scale(1)}}
.pxc-cube{--s:118px;position:absolute;left:calc(var(--s)/-2);top:calc(var(--s)/-2);width:var(--s);height:var(--s);
  transform-style:preserve-3d;animation:pxc-spin 7s 1.25s linear infinite, pxc-bob 3s 1.25s ease-in-out infinite}
@keyframes pxc-spin{from{transform:rotateX(-18deg) rotateY(0)}to{transform:rotateX(-18deg) rotateY(360deg)}}
@keyframes pxc-bob{50%{translate:0 -10px}}
.pxc-face{position:absolute;inset:0;border-radius:22px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(145deg,#E0605A 0%,#C94A4A 45%,#8E2A2F 100%);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.22),inset 0 -14px 30px rgba(0,0,0,.25),0 0 40px rgba(201,74,74,.35);
  backface-visibility:visible}
.pxc-face img{width:62%;height:62%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35)) brightness(1.08)}
.pxc-front{transform:translateZ(calc(var(--s)/2))}
.pxc-back{transform:rotateY(180deg) translateZ(calc(var(--s)/2))}
.pxc-right{transform:rotateY(90deg) translateZ(calc(var(--s)/2));filter:brightness(.82)}
.pxc-left{transform:rotateY(-90deg) translateZ(calc(var(--s)/2));filter:brightness(.82)}
.pxc-top{transform:rotateX(90deg) translateZ(calc(var(--s)/2));filter:brightness(1.12)}
.pxc-bottom{transform:rotateX(-90deg) translateZ(calc(var(--s)/2));filter:brightness(.6)}

/* Orbit rings, tilted in 3D, with glowing moons. (Never fade a preserve-3d group:
   Chrome flattens and clips it, so the fade is on the flat ring itself.) */
.pxc-orbit{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}
.pxc-orbit1{transform:rotateX(74deg) rotateY(-12deg)}
.pxc-orbit2{transform:rotateX(66deg) rotateY(28deg)}
@keyframes pxc-fade{to{opacity:1}}
.pxc-ring{position:absolute;width:250px;height:250px;left:-125px;top:-125px;border-radius:50%;
  border:2px solid rgba(246,207,207,.35);box-shadow:0 0 18px rgba(201,74,74,.45),inset 0 0 18px rgba(201,74,74,.3);
  opacity:0;animation:pxc-fade .6s 1.1s ease-out forwards,pxc-orbit 4.5s linear infinite}
.pxc-orbit2 .pxc-ring{width:310px;height:310px;left:-155px;top:-155px;border-color:rgba(249,115,22,.3);
  animation:pxc-fade .6s 1.1s ease-out forwards,pxc-orbit 6.5s linear infinite reverse}
@keyframes pxc-orbit{to{transform:rotateZ(360deg)}}
.pxc-ring i{position:absolute;width:12px;height:12px;margin:-6px;border-radius:50%;background:#fff;
  box-shadow:0 0 12px 4px rgba(250,204,21,.8)}
.pxc-ring i:nth-child(1){left:50%;top:0}
.pxc-ring i:nth-child(2){left:0;top:50%;background:#F6CFCF;box-shadow:0 0 12px 4px rgba(236,72,153,.8)}
.pxc-ring i:nth-child(3){left:100%;top:50%;background:#FDBA74;box-shadow:0 0 12px 4px rgba(249,115,22,.8)}

/* Shockwave when it lands */
.pxc-shock{position:absolute;left:50%;top:50%;width:140px;height:140px;margin:-70px;border-radius:50%;
  border:3px solid rgba(255,255,255,.8);transform:rotateX(78deg) scale(.2);opacity:0;
  animation:pxc-shock 1.1s 1.05s ease-out forwards}
.pxc-shock2{border-color:rgba(201,74,74,.9);animation-delay:1.25s}
@keyframes pxc-shock{0%{opacity:1;transform:rotateX(78deg) scale(.2)}100%{opacity:0;transform:rotateX(78deg) scale(4.2)}}

/* 3D confetti that flips as it falls */
.pxc-confetti{position:absolute;inset:0;perspective:700px;pointer-events:none}
.pxc-confetti span{position:absolute;top:-30px;opacity:0;transform-style:preserve-3d;
  animation-name:pxc-fall;animation-timing-function:cubic-bezier(.3,.4,.5,1);animation-fill-mode:forwards}
@keyframes pxc-fall{
  0%{opacity:1;transform:translate3d(0,0,var(--z)) rotateX(0) rotateY(0) rotateZ(0)}
  85%{opacity:1}
  100%{opacity:0;transform:translate3d(var(--drift),110vh,var(--z)) rotateX(var(--sx)) rotateY(var(--sy)) rotateZ(220deg)}}

/* The words tilt in, in 3D */
.pxc-text{position:relative;text-align:center;padding:0 20px;max-width:760px;perspective:600px;margin-top:5vh}
.pxc-kicker,.pxc-title,.pxc-wish,.pxc-btn,.pxc-bar{opacity:0;transform-origin:50% 100%;animation:pxc-tilt .8s cubic-bezier(.2,.9,.3,1.2) forwards}
.pxc-kicker{animation-delay:1.3s;font-size:13px;font-weight:800;letter-spacing:.42em;text-transform:uppercase;color:#F6CFCF;padding-left:.42em}
.pxc-title{animation-delay:1.5s;margin:10px 0 12px;font-size:clamp(28px,6.2vw,56px);line-height:1.08;font-weight:800;
  overflow-wrap:anywhere;
  text-shadow:0 1px 0 #e5b3b3,0 2px 0 #d99a9a,0 3px 0 #c97f7f,0 4px 0 #b86565,0 5px 0 #9e4a4a,0 6px 0 #7f3535,
    0 14px 22px rgba(0,0,0,.55),0 0 40px rgba(201,74,74,.45)}
.pxc-title span{background:linear-gradient(90deg,#fff 0%,#FDE2E2 35%,#fff 50%,#FDE2E2 65%,#fff 100%);
  background-size:200% 100%;-webkit-background-clip:text;background-clip:text;
  animation:pxc-shine 3s 2.3s linear infinite}
@keyframes pxc-shine{to{background-position:-200% 0}}
.pxc-wish{animation-delay:1.8s;font-size:clamp(16px,2.6vw,22px);color:#f3d6d6}
.pxc-wish strong{color:#fff;font-weight:800;background:linear-gradient(90deg,#F97316,#EC4899);-webkit-background-clip:text;background-clip:text;color:transparent}
.pxc-btn{animation-delay:2.2s;margin-top:26px;display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:999px;
  font-weight:700;font-size:14px;color:#fff;border:0;cursor:pointer;
  background:linear-gradient(90deg,#F97316,#EC4899);box-shadow:0 10px 30px rgba(236,72,153,.35)}
.pxc-btn:hover{filter:brightness(1.08)}
.pxc-bar{animation-delay:2.2s;width:160px;height:3px;margin:18px auto 0;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}
.pxc-bar span{display:block;height:100%;width:100%;background:rgba(255,255,255,.7);transform-origin:left;animation-name:pxc-bar;animation-timing-function:linear;animation-fill-mode:forwards}
@keyframes pxc-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes pxc-tilt{from{opacity:0;transform:rotateX(85deg) translateY(30px)}to{opacity:1;transform:rotateX(0) translateY(0)}}

@media (max-width:480px){.pxc-stage{width:200px;height:200px}.pxc-cube{--s:92px}
  .pxc-ring{width:200px;height:200px;left:-100px;top:-100px}.pxc-orbit2 .pxc-ring{width:250px;height:250px;left:-125px;top:-125px}}

@media (prefers-reduced-motion:reduce){
  .pxc-root *,.pxc-root{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important}
  .pxc-confetti{display:none}}
`;
