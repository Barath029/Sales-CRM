import { createTheme } from '@mui/material/styles';

// Palette requested by user
export const brandColors = {
  midnight: '#0B0720',    // Deepest midnight violet
  royalIndigo: '#25134D', // Deep royal indigo
  electricViolet: '#6A2FC8', // Vivid brand action purple
  lavender: '#9D71E8',    // Soft radiant lilac
  pastelLilac: '#D1B8FF', // Soft border & pill highlight
  tintMist: '#F2E9FF',    // Ultra-light surface tint
  canvasBg: '#FAF8FD',    // Clean background with lilac undertone
};

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: brandColors.electricViolet,   // #6A2FC8
      dark: brandColors.royalIndigo,      // #25134D
      light: brandColors.lavender,        // #9D71E8
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: brandColors.royalIndigo,      // #25134D
      dark: brandColors.midnight,         // #0B0720
      light: brandColors.electricViolet,  // #6A2FC8
      contrastText: '#FFFFFF',
    },
    background: {
      default: brandColors.canvasBg,
      paper: '#FFFFFF',
    },
    text: {
      primary: brandColors.midnight,      // #0B0720
      secondary: '#4A3D63',               // Refined readable purple-slate
    },
    divider: '#E8DFF5',                   // Subtle border derived from #D1B8FF
    info: {
      main: brandColors.lavender,
      light: brandColors.pastelLilac,
    },
  },
  typography: {
    fontFamily: '"Poppins", "Plus Jakarta Sans", "Inter", sans-serif',
    h1: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontWeight: 700,
      color: brandColors.midnight,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontWeight: 700,
      color: brandColors.midnight,
      letterSpacing: '-0.015em',
    },
    h3: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontWeight: 600,
      color: brandColors.midnight,
      letterSpacing: '-0.01em',
    },
    h4: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontWeight: 600,
      color: brandColors.midnight,
    },
    h5: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontWeight: 600,
      color: brandColors.midnight,
    },
    h6: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontWeight: 600,
      color: brandColors.midnight,
    },
    subtitle1: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontSize: '0.95rem',
      fontWeight: 500,
      color: brandColors.midnight,
    },
    subtitle2: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      fontSize: '0.875rem',
      fontWeight: 500,
    },
    body1: {
      fontFamily: '"Poppins", "Inter", sans-serif',
      fontSize: '0.925rem',
    },
    body2: {
      fontFamily: '"Poppins", "Inter", sans-serif',
      fontSize: '0.85rem',
    },
    button: {
      fontFamily: '"Poppins", "Plus Jakarta Sans", sans-serif',
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
    caption: {
      fontFamily: '"Poppins", "Inter", sans-serif',
      fontSize: '0.75rem',
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiInputLabel: {
      defaultProps: {
        shrink: true,
      },
      styleOverrides: {
        root: {
          fontSize: '0.88rem',
          fontWeight: 600,
          color: brandColors.midnight,
          '&.Mui-focused': {
            color: brandColors.electricViolet,
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        InputLabelProps: {
          shrink: true,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: '#FFFFFF',
          '& fieldset': {
            borderColor: '#D8CEEC',
          },
          '&:hover fieldset': {
            borderColor: brandColors.lavender,
          },
          '&.Mui-focused fieldset': {
            borderColor: brandColors.electricViolet,
            borderWidth: '1.5px',
          },
        },
        input: {
          padding: '10px 14px',
          '&:-webkit-autofill': {
            WebkitBoxShadow: '0 0 0 100px #FAF8FD inset !important',
            WebkitTextFillColor: `${brandColors.midnight} !important`,
          },
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '7px 18px',
          fontWeight: 600,
          transition: 'all 0.2s ease-in-out',
        },
        containedPrimary: {
          backgroundColor: brandColors.electricViolet,
          '&:hover': {
            backgroundColor: brandColors.royalIndigo,
          },
        },
        outlinedPrimary: {
          borderColor: brandColors.pastelLilac,
          color: brandColors.electricViolet,
          '&:hover': {
            borderColor: brandColors.electricViolet,
            backgroundColor: brandColors.tintMist,
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: '1px solid #ECE4F7',
          boxShadow: '0 2px 8px -2px rgba(11, 7, 32, 0.05), 0 1px 4px -1px rgba(106, 47, 200, 0.04)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: 12,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 6,
        },
        colorPrimary: {
          backgroundColor: brandColors.tintMist,
          color: brandColors.electricViolet,
          border: `1px solid ${brandColors.pastelLilac}`,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          transition: 'all 0.15s ease',
        },
      },
    },
  },
});
