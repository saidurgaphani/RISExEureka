import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const ScrollToTop: React.FC = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    const lenis = (window as any).__lenis;

    if (!hash) {
      if (lenis) {
        lenis.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    } else {
      const element = document.querySelector(hash) as HTMLElement | null;
      if (element) {
        if (lenis) {
          lenis.scrollTo(element, { offset: -70, duration: 1.2 });
        } else {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        if (lenis) {
          lenis.scrollTo(0, { immediate: true });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      }
    }
  }, [pathname, search, hash]);

  return null;
};

export default ScrollToTop;
