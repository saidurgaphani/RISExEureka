import React from 'react';

interface EurekaLogoProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Official E-Cell IIT Bombay's Eureka! Road to Enterprise 2026 vector logo
 */
export const EurekaHeroBrand: React.FC<EurekaLogoProps> = ({
  className = '',
  style = {},
}) => {
  return (
    <div
      className={`eureka-hero-brand ${className}`}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        verticalAlign: 'middle',
        userSelect: 'none',
        lineHeight: 1,
        ...style,
      }}
    >
      {/* Top subtitle: E-CELL IIT BOMBAY'S */}
      <span
        style={{
          color: '#1D80F8',
          fontSize: 'clamp(0.65rem, 1.8vw, 1.1rem)',
          fontWeight: 800,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          marginBottom: '2px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        E-CELL IIT BOMBAY'S
      </span>

      {/* Main Lockup: Emblem + EUREKA! */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'clamp(8px, 1.5vw, 16px)',
        }}
      >
        {/* Vector Emblem E! */}
        <svg
          viewBox="0 0 110 110"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            height: 'clamp(2.4rem, 6.5vw, 4.4rem)',
            width: 'auto',
            display: 'block',
            flexShrink: 0,
          }}
        >
          {/* Navy E Curved Arc */}
          <path
            d="M84 22C72 13 58 10 44 11C24 13 9 29 8 49C7 70 22 89 43 93C60 96 76 89 88 78M10 52H84"
            stroke="#16235B"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Blue Exclamation Mark Bar */}
          <path
            d="M98 12L98 62"
            stroke="#1D80F8"
            strokeWidth="15"
            strokeLinecap="round"
          />
          {/* Blue Exclamation Mark Dot */}
          <circle
            cx="98"
            cy="84"
            r="8"
            fill="#1D80F8"
          />
        </svg>

        {/* EUREKA! Wordmark */}
        <span
          style={{
            color: '#16235B',
            fontSize: 'clamp(2.4rem, 6.5vw, 4.4rem)',
            fontWeight: 900,
            letterSpacing: '-0.02em',
            fontFamily: 'Inter, Montserrat, sans-serif',
            lineHeight: 0.9,
          }}
        >
          EUREKA!
        </span>
      </div>

      {/* Bottom tagline: ROAD TO ENTERPRISE 2026 */}
      <span
        style={{
          color: '#1D80F8',
          fontSize: 'clamp(0.75rem, 2vw, 1.25rem)',
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          marginTop: '4px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        ROAD TO ENTERPRISE 2026
      </span>
    </div>
  );
};

export const EurekaEmblem: React.FC<{ size?: number; className?: string }> = ({
  size = 48,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <path
        d="M84 22C72 13 58 10 44 11C24 13 9 29 8 49C7 70 22 89 43 93C60 96 76 89 88 78M10 52H84"
        stroke="#16235B"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M98 12L98 62"
        stroke="#1D80F8"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <circle
        cx="98"
        cy="84"
        r="8"
        fill="#1D80F8"
      />
    </svg>
  );
};

export default EurekaHeroBrand;
