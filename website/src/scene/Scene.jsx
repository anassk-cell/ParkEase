import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createParkingScene } from './createParkingScene.js';

export default function Scene() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let handle = null;
    let trigger = null;
    let alive = true;

    try {
      handle = createParkingScene(canvasRef.current, { reduced });
    } catch (err) {
      // No WebGL: the CSS fallback behind the canvas stays visible.
      console.error('ParkEase 3D scene could not start:', err);
      return undefined;
    }

    if (!reduced) {
      trigger = ScrollTrigger.create({
        trigger: document.documentElement,
        start: 0,
        end: 'max',
        onUpdate: (self) => handle?.setProgress(self.progress),
      });
    }

    return () => {
      alive = false;
      trigger?.kill();
      handle?.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_20%,#12233d_0%,#080e1a_45%,#05080f_100%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(3,5,10,0.72)_100%)]" />
    </div>
  );
}
