import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  Link,
  CircularProgress,
  MenuItem,
  Grid,
} from '@mui/material';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import api from '../../core/api/client';
import { useAuth } from '../../core/auth/AuthContext';
import { brandColors } from '../../core/theme/theme';

const CURRENCIES = [
  { code: 'INR', symbol: '₹' },
  { code: 'USD', symbol: '$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'AUD', symbol: 'A$' },
];

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    industry: 'Software / SaaS',
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.post('/auth/register', formData);
      login(res.data.token, res.data.user, res.data.workspace, res.data.role);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: brandColors.midnight,
        backgroundImage: `radial-gradient(circle at 50% 20%, ${brandColors.royalIndigo} 0%, ${brandColors.midnight} 80%)`,
        p: 2.5,
      }}
    >
      <Card sx={{ maxWidth: 540, width: '100%', p: 1, border: `1px solid ${brandColors.royalIndigo}`, borderRadius: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 3.5 }}>
            <Box
              sx={{
                width: 50,
                height: 50,
                borderRadius: 2.5,
                bgcolor: brandColors.electricViolet,
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.4rem',
                fontFamily: '"Poppins", sans-serif',
                mb: 2,
                boxShadow: '0 4px 14px rgba(106, 47, 200, 0.4)',
              }}
            >
              S
            </Box>
            <Typography variant="h5" fontWeight={700} color={brandColors.midnight}>
              Launch your CRM Workspace
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Create your multi-tenant sales pipeline in less than 2 minutes
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: brandColors.midnight, mb: 0.8, display: 'block' }}>
                  Your Full Name *
                </Typography>
                <TextField
                  name="name"
                  fullWidth
                  required
                  size="small"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="admin"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: brandColors.midnight, mb: 0.8, display: 'block' }}>
                  Work Email *
                </Typography>
                <TextField
                  name="email"
                  type="email"
                  fullWidth
                  required
                  size="small"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="admin123@gmail.com"
                />
              </Grid>
            </Grid>

            <Box>
              <Typography variant="caption" sx={{ fontWeight: 600, color: brandColors.midnight, mb: 0.8, display: 'block' }}>
                Password (min 8 characters) *
              </Typography>
              <TextField
                name="password"
                type="password"
                fullWidth
                required
                size="small"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
              />
            </Box>

            <Box>
              <Typography variant="caption" sx={{ fontWeight: 600, color: brandColors.midnight, mb: 0.8, display: 'block' }}>
                Company / Workspace Name *
              </Typography>
              <TextField
                name="companyName"
                fullWidth
                required
                size="small"
                value={formData.companyName}
                onChange={handleChange}
                placeholder="Global Solutions"
              />
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: brandColors.midnight, mb: 0.8, display: 'block' }}>
                  Default Currency
                </Typography>
                <TextField
                  select
                  name="currency"
                  fullWidth
                  size="small"
                  value={formData.currency}
                  onChange={handleChange}
                >
                  {CURRENCIES.map((c) => (
                    <MenuItem key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: brandColors.midnight, mb: 0.8, display: 'block' }}>
                  Industry
                </Typography>
                <TextField
                  name="industry"
                  fullWidth
                  size="small"
                  value={formData.industry}
                  onChange={handleChange}
                  placeholder="Software / SaaS"
                />
              </Grid>
            </Grid>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
              sx={{
                py: 1.3,
                mt: 1,
                fontWeight: 700,
                bgcolor: brandColors.electricViolet,
                '&:hover': { bgcolor: brandColors.royalIndigo },
                boxShadow: '0 4px 12px rgba(106, 47, 200, 0.3)',
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Launch Workspace'}
            </Button>

            <Typography variant="body2" textAlign="center" color="text.secondary" sx={{ mt: 1 }}>
              Already have an account?{' '}
              <Link component={RouterLink} to="/login" fontWeight={700} sx={{ color: brandColors.electricViolet }} underline="hover">
                Sign In
              </Link>
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};
