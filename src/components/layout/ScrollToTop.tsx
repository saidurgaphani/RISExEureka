import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const ScrollToTop: React.FC = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    const maxAttempts = 40; // 40 * 50ms = 2000ms max wait for DOM rendering

    const scrollToTarget = () => {
      const lenis = (window as any).__lenis;

      if (hash) {
        const element = document.querySelector(hash) as HTMLElement | null;
        if (element) {
          if (lenis) {
            lenis.scrollTo(element, { offset: -72, duration: 1.2 });
          } else {
            const y = element.getBoundingClientRect().top + window.pageYOffset - 72;
            window.scrollTo({ top: y, behavior: 'smooth' });
          }
          return;
        }

        // Element not yet mounted in DOM; retry on next tick
        attempts++;
        if (attempts < maxAttempts) {
          timerId = setTimeout(scrollToTarget, 50);
        } else {
          // Fallback if hash target doesn't exist
          if (lenis) {
            lenis.scrollTo(0, { duration: 0.8 });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      } else {
        // No hash: smooth scroll to top of page
        if (lenis) {
          lenis.scrollTo(0, { duration: 0.9 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };

    // Small delay to allow React route transition / DOM mount
    timerId = setTimeout(scrollToTarget, 30);

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [pathname, search, hash]);

  return null;
};

export default ScrollToTop;
