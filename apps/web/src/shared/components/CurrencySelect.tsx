import React from 'react';
import { Box, MenuItem, TextField, Typography } from '@mui/material';
import { brandColors } from '../../core/theme/theme';
import { getCurrencyOption, WORLD_CURRENCIES } from '../../core/utils/currency';

interface CurrencySelectProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  name?: string;
  label?: string;
  disabled?: boolean;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
}

export const CurrencySelect: React.FC<CurrencySelectProps> = ({
  value,
  onChange,
  name = 'currency',
  label,
  disabled = false,
  size = 'small',
  fullWidth = true,
}) => {
  return (
    <TextField
      select
      name={name}
      label={label}
      fullWidth={fullWidth}
      size={size}
      value={value}
      onChange={onChange}
      disabled={disabled}
      SelectProps={{
        renderValue: (selected) => {
          const c = getCurrencyOption(String(selected || 'INR'));
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 26,
                  height: 20,
                  px: 0.6,
                  borderRadius: 1,
                  bgcolor: '#F3EEFC',
                  color: brandColors.electricViolet,
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  flexShrink: 0,
                }}
              >
                {c.symbol}
              </Box>
              <Typography
                component="span"
                variant="body2"
                noWrap
                sx={{ fontWeight: 600, color: brandColors.midnight }}
              >
                {c.code}
              </Typography>
              <Typography
                component="span"
                variant="body2"
                noWrap
                sx={{ color: 'text.secondary', fontSize: '0.8rem' }}
              >
                {c.name} · {c.country}
              </Typography>
            </Box>
          );
        },
        MenuProps: {
          PaperProps: {
            sx: {
              maxHeight: 320,
              mt: 0.5,
              borderRadius: 2,
              border: '1px solid #ECE4F7',
              boxShadow: '0 10px 28px rgba(11, 7, 32, 0.12)',
            },
          },
        },
      }}
    >
      {WORLD_CURRENCIES.map((c) => (
        <MenuItem
          key={c.code}
          value={c.code}
          sx={{
            py: 1,
            px: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            borderRadius: 1,
            mx: 0.5,
            my: 0.2,
          }}
        >
          <Box
            sx={{
              width: 34,
              height: 26,
              borderRadius: 1,
              bgcolor: '#F3EEFC',
              color: brandColors.electricViolet,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.8rem',
              flexShrink: 0,
            }}
          >
            {c.symbol}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="body2"
              noWrap
              sx={{ fontWeight: 600, color: brandColors.midnight, lineHeight: 1.25 }}
            >
              {c.name}
            </Typography>
            <Typography
              variant="caption"
              noWrap
              sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.2 }}
            >
              {c.country}
            </Typography>
          </Box>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color: brandColors.royalIndigo,
              bgcolor: '#F8F5FD',
              px: 0.9,
              py: 0.3,
              borderRadius: 1,
              fontSize: '0.72rem',
              letterSpacing: '0.03em',
              flexShrink: 0,
            }}
          >
            {c.code}
          </Typography>
        </MenuItem>
      ))}
    </TextField>
  );
};
