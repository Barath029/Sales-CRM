import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Button,
  Avatar,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Language as DomainIcon,
  CheckCircle as CheckIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';

export const CompanyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [company, setCompany] = useState<any>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCompany();
  }, [id]);

  const fetchCompany = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/companies/${id}`);
      setCompany(res.data.company);
      setContacts(res.data.contacts || []);
    } catch (err) {
      console.error('Failed to load company:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress sx={{ color: brandColors.electricViolet }} />
      </Box>
    );
  }

  if (!company) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6">Company not found</Typography>
        <Button onClick={() => navigate('/companies')} sx={{ mt: 2 }}>
          Back to Companies
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1300, mx: 'auto' }}>
      {/* Top Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <IconButton onClick={() => navigate('/companies')} sx={{ color: brandColors.royalIndigo }}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={700} color={brandColors.midnight}>
          {company.name}
        </Typography>
        {company.domain && (
          <Chip
            icon={<DomainIcon sx={{ fontSize: '14px !important' }} />}
            label={company.domain}
            size="small"
            sx={{
              bgcolor: brandColors.tintMist,
              color: brandColors.electricViolet,
              border: `1px solid ${brandColors.pastelLilac}`,
              fontWeight: 600,
            }}
          />
        )}
      </Box>

      {/* 3-ZONE LAYOUT FOR COMPANY */}
      <Grid container spacing={3}>
        {/* ZONE 1 (LEFT): Company Profile */}
        <Grid item xs={12} md={3.5}>
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', mb: 3 }}>
                <Avatar
                  sx={{
                    width: 72,
                    height: 72,
                    bgcolor: brandColors.royalIndigo,
                    color: '#FFFFFF',
                    fontSize: '1.8rem',
                    fontWeight: 700,
                    mb: 1.5,
                    border: `3px solid ${brandColors.pastelLilac}`,
                  }}
                >
                  <BusinessIcon sx={{ fontSize: 36 }} />
                </Avatar>
                <Typography variant="h6" fontWeight={700} color={brandColors.midnight}>
                  {company.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {company.industry || 'No industry set'}
                </Typography>
              </Box>

              <Divider sx={{ mb: 2.5 }} />

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    WEBSITE / DOMAIN
                  </Typography>
                  <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                    {company.domain || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    COMPANY SIZE
                  </Typography>
                  <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                    {company.size ? `${company.size} employees` : '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    ACCOUNT OWNER
                  </Typography>
                  <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                    {company.ownerName || 'Unassigned'}
                    {company.custom?.ownerType ? ` • ${company.custom.ownerType}` : ''}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    PHONE
                  </Typography>
                  <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                    {company.phone || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    CREATED ON
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {new Date(company.createdAt).toLocaleDateString()}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* ZONE 2 (CENTER): Company Level Timeline */}
        <Grid item xs={12} md={5}>
          <Card sx={{ border: '1px solid #ECE4F7', minHeight: 480 }}>
            <CardHeader
              title="Account Activity Timeline"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="Consolidated touchpoints across all people at this company"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 3 }}>
              <List disablePadding>
                <ListItem sx={{ px: 1, py: 1.5, alignItems: 'flex-start' }}>
                  <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                    <CheckIcon color="success" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle2" fontWeight={600}>
                        Company account created
                      </Typography>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary">
                        {new Date(company.createdAt).toLocaleString()}
                      </Typography>
                    }
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* ZONE 3 (RIGHT): Linked Contacts & Deals */}
        <Grid item xs={12} md={3.5}>
          {/* Linked Contacts at Company */}
          <Card sx={{ border: '1px solid #ECE4F7', mb: 2.5 }}>
            <CardHeader
              title={`People at ${company.name} (${contacts.length})`}
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight }}
              action={
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => navigate('/contacts')}
                  sx={{ color: brandColors.electricViolet }}
                >
                  Add Person
                </Button>
              }
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 0 }}>
              {contacts.length === 0 ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No contacts linked to this company yet.
                  </Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {contacts.map((c) => (
                    <ListItem
                      key={c.id}
                      sx={{ px: 2.5, py: 1.5, cursor: 'pointer', '&:hover': { bgcolor: brandColors.tintMist } }}
                      onClick={() => navigate(`/contacts/${c.id}`)}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="subtitle2" fontWeight={600} color={brandColors.midnight}>
                            {c.name}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {c.jobTitle ? `${c.jobTitle} • ` : ''}{c.email}
                          </Typography>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>

          {/* Associated Deals */}
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardHeader
              title="Deals"
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight }}
              action={
                <Button size="small" onClick={() => navigate('/deals')} sx={{ color: brandColors.electricViolet }}>
                  + Deal
                </Button>
              }
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 1 }}>
                0 active sales opportunities.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
