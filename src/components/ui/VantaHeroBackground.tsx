import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
// @ts-ignore
import WAVES from 'vanta/dist/vanta.waves.min';

interface VantaHeroBackgroundProps {
  children?: React.ReactNode;
  className?: string;
}

export const VantaHeroBackground: React.FC<VantaHeroBackgroundProps> = ({ children, className = '' }) => {
  const vantaRef = useRef<HTMLDivElement>(null);
  const vantaEffect = useRef<any>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !vantaRef.current) return;

    try {
      vantaEffect.current = WAVES({
        el: vantaRef.current,
        THREE: THREE,
        mouseControls: true,
        touchControls: false,
        gyroControls: false,
        minHeight: 200.00,
        minWidth: 200.00,
        scale: 1.00,
        scaleMobile: 1.00,
        color: 0x090d16,
        shininess: 35.00,
        waveHeight: 15.00,
        waveSpeed: 0.75,
        zoom: 0.95,
      });
    } catch (err) {
      console.warn('Vanta initialization fallback:', err);
    }

    // Pause when hero is out of viewport to preserve 60FPS
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (vantaEffect.current) {
            if (entry.isIntersecting) {
              vantaEffect.current.resume?.();
            } else {
              vantaEffect.current.pause?.();
            }
          }
        });
      },
      { threshold: 0.05 }
    );

    if (vantaRef.current) {
      observer.observe(vantaRef.current);
    }

    return () => {
      observer.disconnect();
      if (vantaEffect.current) {
        vantaEffect.current.destroy();
        vantaEffect.current = null;
      }
    };
  }, []);

  return (
    <div ref={vantaRef} className={`vanta-hero-wrapper ${className}`}>
      {children}
    </div>
  );
};

export default VantaHeroBackground;
