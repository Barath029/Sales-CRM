import React from 'react';
import { Box, Typography } from '@mui/material';

interface DealCelebrationOverlayProps {
  dealName: string;
  formattedAmount: string;
}

const CONFETTI_COLORS = [
  '#38BDF8',
  '#F472B6',
  '#FBBF24',
  '#34D399',
  '#A78BFA',
  '#FB7185',
  '#0284C7',
  '#FFFFFF',
];

const LEFT_PAPERS = Array.from({ length: 20 }, (_, i) => ({
  id: `l-${i}`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  startY: 25 + ((i * 19) % 55), // 25vh to 80vh
  endX: 38 + ((i * 11) % 24),   // flows into 38vw..62vw (center)
  endY: 32 + ((i * 13) % 36),   // flows into 32vh..68vh (center)
  rotate: 180 + ((i * 67) % 360),
  delay: (i % 5) * 0.08,
  width: 10 + (i % 4) * 3,
  height: 16 + (i % 3) * 5,
}));

const RIGHT_PAPERS = Array.from({ length: 20 }, (_, i) => ({
  id: `r-${i}`,
  color: CONFETTI_COLORS[(i + 3) % CONFETTI_COLORS.length],
  startY: 25 + ((i * 23) % 55),
  endX: 38 + ((i * 13) % 24),
  endY: 32 + ((i * 17) % 36),
  rotate: -180 - ((i * 61) % 360),
  delay: (i % 5) * 0.08,
  width: 10 + (i % 4) * 3,
  height: 16 + (i % 3) * 5,
}));

export const DealCelebrationOverlay: React.FC<DealCelebrationOverlayProps> = ({
  dealName,
  formattedAmount,
}) => {
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        pointerEvents: 'none',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        animation: 'overlayFade 2.5s ease-in-out forwards',
        '@keyframes overlayFade': {
          '0%': { opacity: 0 },
          '10%': { opacity: 1 },
          '82%': { opacity: 1 },
          '100%': { opacity: 0 },
        },
      }}
    >
      {/* Center Congrats Text Only (No shape behind it, theme gradient text) */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          textAlign: 'center',
          px: 3,
          animation: 'centerPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
          '@keyframes centerPop': {
            '0%': { transform: 'scale(0.65)', opacity: 0 },
            '100%': { transform: 'scale(1)', opacity: 1 },
          },
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: '2.1rem', sm: '3.1rem' },
            fontWeight: 900,
            letterSpacing: '-0.025em',
            lineHeight: 1.12,
            background: 'linear-gradient(135deg, #0369A1 0%, #0284C7 45%, #EC4899 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 4px 14px rgba(15, 23, 42, 0.16))',
          }}
        >
          CONGRATS! DEAL CLOSED!
        </Typography>
        <Typography
          sx={{
            mt: 0.9,
            fontSize: { xs: '1.1rem', sm: '1.4rem' },
            fontWeight: 800,
            background: 'linear-gradient(135deg, #0F172A 0%, #0369A1 60%, #DB2777 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 2px 8px rgba(255, 255, 255, 0.9))',
          }}
        >
          {dealName} • {formattedAmount}
        </Typography>
        <Typography
          sx={{
            mt: 0.4,
            fontSize: { xs: '0.88rem', sm: '1rem' },
            fontWeight: 700,
            color: '#0369A1',
            textShadow: '0 2px 10px rgba(255, 255, 255, 0.95)',
          }}
        >
          Moved to Closed & Completed Deals
        </Typography>
      </Box>

      {/* Left Party Popper Launcher */}
      <Box
        sx={{
          position: 'fixed',
          left: 24,
          top: '54%',
          zIndex: 2,
          fontSize: { xs: '3rem', sm: '4.2rem' },
          lineHeight: 1,
          transform: 'translateY(-50%) rotate(15deg)',
          animation: 'leftPopperKick 0.6s ease-out',
          '@keyframes leftPopperKick': {
            '0%': { transform: 'translate(-40px, -50%) scale(0.5) rotate(-10deg)' },
            '60%': { transform: 'translate(10px, -50%) scale(1.15) rotate(18deg)' },
            '100%': { transform: 'translate(0, -50%) scale(1) rotate(15deg)' },
          },
        }}
      >
        🎉
      </Box>

      {/* Right Party Popper Launcher (Mirrored) */}
      <Box
        sx={{
          position: 'fixed',
          right: 24,
          top: '54%',
          zIndex: 2,
          fontSize: { xs: '3rem', sm: '4.2rem' },
          lineHeight: 1,
          transform: 'translateY(-50%) scaleX(-1) rotate(15deg)',
          animation: 'rightPopperKick 0.6s ease-out',
          '@keyframes rightPopperKick': {
            '0%': { transform: 'translate(40px, -50%) scaleX(-0.5) scaleY(0.5) rotate(-10deg)' },
            '60%': { transform: 'translate(-10px, -50%) scaleX(-1.15) scaleY(1.15) rotate(18deg)' },
            '100%': { transform: 'translate(0, -50%) scaleX(-1) scaleY(1) rotate(15deg)' },
          },
        }}
      >
        🎉
      </Box>

      {/* Celebration Papers Flowing from Left to Center */}
      {LEFT_PAPERS.map((p) => (
        <Box
          key={p.id}
          sx={{
            position: 'fixed',
            left: 0,
            top: 0,
            zIndex: 3,
            width: p.width,
            height: p.height,
            bgcolor: p.color,
            borderRadius: '3px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
            animation: `flowLeft_${p.id} 2.3s cubic-bezier(0.22, 1, 0.36, 1) ${p.delay}s forwards`,
            [`@keyframes flowLeft_${p.id}`]: {
              '0%': {
                transform: `translate(-20px, ${p.startY}vh) rotate(0deg) scale(0.7)`,
                opacity: 0,
              },
              '15%': {
                opacity: 1,
              },
              '80%': {
                opacity: 1,
              },
              '100%': {
                transform: `translate(${p.endX}vw, ${p.endY}vh) rotate(${p.rotate}deg) scale(1.05)`,
                opacity: 0,
              },
            },
          }}
        />
      ))}

      {/* Celebration Papers Flowing from Right to Center */}
      {RIGHT_PAPERS.map((p) => (
        <Box
          key={p.id}
          sx={{
            position: 'fixed',
            left: 0,
            top: 0,
            zIndex: 3,
            width: p.width,
            height: p.height,
            bgcolor: p.color,
            borderRadius: '3px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
            animation: `flowRight_${p.id} 2.3s cubic-bezier(0.22, 1, 0.36, 1) ${p.delay}s forwards`,
            [`@keyframes flowRight_${p.id}`]: {
              '0%': {
                transform: `translate(102vw, ${p.startY}vh) rotate(0deg) scale(0.7)`,
                opacity: 0,
              },
              '15%': {
                opacity: 1,
              },
              '80%': {
                opacity: 1,
              },
              '100%': {
                transform: `translate(${p.endX}vw, ${p.endY}vh) rotate(${p.rotate}deg) scale(1.05)`,
                opacity: 0,
              },
            },
          }}
        />
      ))}
    </Box>
  );
};
