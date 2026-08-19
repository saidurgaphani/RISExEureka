import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface AppLayoutProps {
  hideFooter?: boolean;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ hideFooter = false }) => {
  return (
    <>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      {!hideFooter && <Footer />}
    </>
  );
};
