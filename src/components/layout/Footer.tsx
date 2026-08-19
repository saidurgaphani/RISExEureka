import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer__inner container">
        <div className="footer__grid">
          <div className="footer__brand">
            <div className="footer__logo">
              <img
                src="/rise.jpeg"
                alt="RISE Logo"
                style={{ width: '24px', height: '24px', borderRadius: '5px', objectFit: 'cover', marginRight: '6px' }}
              />
              <span className="footer__logo-text">RISE</span>
              <span className="footer__logo-accent">×</span>
              <span className="footer__logo-text">Eureka!</span>
            </div>
            <p className="footer__tagline">
              Campus Pitching Competition by RISE / E-Cell
            </p>
          </div>

          <div className="footer__group">
            <h4 className="footer__heading">Platform</h4>
            <Link to="/register" className="footer__link">Register</Link>
            <Link to="/login" className="footer__link">Login</Link>
            <Link to="/dashboard" className="footer__link">Dashboard</Link>
          </div>

          <div className="footer__group">
            <h4 className="footer__heading">Event</h4>
            <a href="/#how-it-works" className="footer__link">How It Works</a>
            <a href="/#eligibility" className="footer__link">Eligibility</a>
            <a href="/#faq" className="footer__link">FAQ</a>
          </div>

          <div className="footer__group">
            <h4 className="footer__heading">Important</h4>
            <p className="footer__nec">NEC Referral ID</p>
            <p className="footer__nec-value">NEC2685106</p>
            <p className="footer__deadline">Deadline: 20 Aug 2026</p>
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__legal">
            © {currentYear} RISE / E-Cell. All rights reserved.
          </p>
          <p className="footer__legal">
            Powered by RISExEureka! Platform
          </p>
        </div>
      </div>
    </footer>
  );
};
