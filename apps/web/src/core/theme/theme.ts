import { createTheme } from '@mui/material/styles';

// Global Sky-Blue, Crisp Charcoal & Soft-Cloud SaaS Palette
export const brandColors = {
  midnight: '#0F172A',       // Crisp obsidian charcoal for headings & primary text
  royalIndigo: '#0369A1',    // Deep ocean sky blue
  electricViolet: '#0284C7', // Vibrant sky blue primary action
  lavender: '#38BDF8',       // Bright sky cyan accent
  pastelLilac: '#BAE6FD',    // Soft sky border & pill highlight
  tintMist: '#E0F2FE',       // Airy ice-blue surface tint
  canvasBg: '#F8FAFC',       // Clean cloud canvas
};

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: brandColors.electricViolet,   // #0284C7
      dark: brandColors.royalIndigo,      // #0369A1
      light: brandColors.lavender,        // #38BDF8
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: brandColors.royalIndigo,      // #0369A1
      dark: brandColors.midnight,         // #0F172A
      light: brandColors.electricViolet,  // #0284C7
      contrastText: '#FFFFFF',
    },
    background: {
      default: brandColors.canvasBg,
      paper: '#FFFFFF',
    },
    text: {
      primary: brandColors.midnight,      // #0F172A
      secondary: '#475569',               // Clean readable slate
    },
    divider: '#E2E8F0',                   // Subtle neutral slate border
    info: {
      main: brandColors.lavender,
      light: brandColors.pastelLilac,
    },
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h1: {
      fontWeight: 700,
      color: brandColors.midnight,
      letterSpacing: '-0.025em',
    },
    h2: {
      fontWeight: 700,
      color: brandColors.midnight,
      letterSpacing: '-0.02em',
    },
    h3: {
      fontWeight: 600,
      color: brandColors.midnight,
      letterSpacing: '-0.015em',
    },
    h4: {
      fontWeight: 600,
      color: brandColors.midnight,
      letterSpacing: '-0.01em',
    },
    h5: {
      fontWeight: 600,
      color: brandColors.midnight,
    },
    h6: {
      fontWeight: 600,
      color: brandColors.midnight,
    },
    subtitle1: {
      fontSize: '0.95rem',
      fontWeight: 500,
      color: brandColors.midnight,
    },
    subtitle2: {
      fontSize: '0.875rem',
      fontWeight: 600,
    },
    body1: {
      fontSize: '0.925rem',
      lineHeight: 1.55,
    },
    body2: {
      fontSize: '0.85rem',
      lineHeight: 1.5,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
    caption: {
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
          transition: 'all 0.18s ease-in-out',
          '&.MuiButton-colorInherit': {
            border: '1.5px solid #FECACA',
            color: '#991B1B',
            backgroundColor: '#FFF5F5',
            '&:hover, &:focus-visible, &:active': {
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              borderColor: '#DC2626',
              boxShadow: '0 0 0 4px rgba(239, 68, 68, 0.22), 0 4px 12px rgba(220, 38, 38, 0.2)',
              transform: 'translateY(-1px)',
            },
          },
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 68%, #F472B6 100%)',
          boxShadow: '0 4px 12px rgba(2, 132, 199, 0.22)',
          '&:hover': {
            background: 'linear-gradient(135deg, #0369A1 0%, #0284C7 68%, #EC4899 100%)',
            boxShadow: '0 6px 16px rgba(2, 132, 199, 0.28)',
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
        textInherit: {
          border: '1px solid transparent',
          '&:hover': {
            backgroundColor: '#FEF2F2',
            color: '#DC2626',
            borderColor: '#FCA5A5',
            boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.18), 0 4px 12px rgba(220, 38, 38, 0.16)',
            transform: 'translateY(-1px)',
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
