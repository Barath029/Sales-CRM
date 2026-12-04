import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  TextField,
  InputAdornment,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  CircularProgress,
  Skeleton,
  Alert,
  IconButton,
  Tooltip,
  Divider,
  Drawer,
  ToggleButtonGroup,
  ToggleButton,
  Avatar,
  useTheme,
  useMediaQuery,
  MenuItem,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Close as CloseIcon,
  OpenInNew as OpenIcon,
  Language as DomainIcon,
  CloudUpload as UploadIcon,
  VisibilityOutlined as EyeIcon,
  ViewList as ListViewIcon,
  GridView as GridViewIcon,
  PhoneOutlined as PhoneIcon,
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrency } from '../../core/utils/currency';
import { BulkImportDialog } from '../../shared/components/BulkImportDialog';

export const CompaniesPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [searchParams, setSearchParams] = useSearchParams();
  const { workspace } = useAuth();
  const [companyPreviewCache, setCompanyPreviewCache] = useState<Record<string, { contacts: any[]; deals: any[] }>>({});
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [previewCompany, setPreviewCompany] = useState<any | null>(null);

  const prefetchCompanyDetails = async (companyId: string) => {
    if (companyPreviewCache[companyId]) return;
    try {
      const res = await api.get(`/companies/${companyId}`);
      setCompanyPreviewCache((prev) => ({
        ...prev,
        [companyId]: {
          contacts: res.data.contacts || [],
          deals: res.data.deals || [],
        },
      }));
    } catch {
      // Silently ignore preview prefetch errors
    }
  };

  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [importOpen, setImportOpen] = useState(false);

  // Add Company Modal
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('');
  const [phone, setPhone] = useState('');
  const [size, setSize] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [ownerType, setOwnerType] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    fetchCompanies();
  }, [search]);

  useEffect(() => {
    api
      .get('/workspaces/members')
      .then((res) => setMembers(res.data.members || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (searchParams.get('quickAdd') === '1') {
      resetForm();
      setAddOpen(true);
      searchParams.delete('quickAdd');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const onImported = () => fetchCompanies();
    window.addEventListener('crm:data-imported', onImported);
    return () => window.removeEventListener('crm:data-imported', onImported);
  }, []);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 500 };
      if (search) params.search = search;

      const res = await api.get('/companies', { params });
      setCompanies(res.data.companies);
    } catch (err) {
      console.error('Failed to load companies:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddLoading(true);

    try {
      const res = await api.post('/companies', {
        name,
        domain,
        industry,
        phone,
        size: size.trim() || undefined,
        ownerId: ownerId || undefined,
        custom: ownerType.trim() ? { ownerType: ownerType.trim() } : undefined,
      });

      setAddOpen(false);
      resetForm();
      fetchCompanies();
      if (res.data.company?.id) {
        navigate(`/companies/${res.data.company.id}`);
      }
    } catch (err: any) {
      setAddError(err.response?.data?.error || 'Failed to create company');
    } finally {
      setAddLoading(false);
    }
  };

  const resetForm = () => {
    setName('');
    setDomain('');
    setIndustry('');
    setPhone('');
    setSize('');
    setOwnerId('');
    setOwnerType('');
    setAddError(null);
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
          mb: { xs: 2, sm: 3 },
        }}
      >
        <Box>
          <Typography
            variant="h5"
            fontWeight={800}
            color={brandColors.midnight}
            sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' }, lineHeight: 1.2 }}
          >
            Companies
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.78rem', sm: '0.85rem' } }}>
            View accounts, organizational hierarchies, and account-level revenue
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', width: { xs: '100%', sm: 'auto' } }}>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(_, v) => v && setViewMode(v)}
            size="small"
            sx={{ height: 34, bgcolor: '#FFFFFF', display: { xs: 'none', md: 'inline-flex' } }}
          >
            <ToggleButton value="table" sx={{ px: 1 }}>
              <Tooltip title="Table View"><ListViewIcon sx={{ fontSize: 17 }} /></Tooltip>
            </ToggleButton>
            <ToggleButton value="grid" sx={{ px: 1 }}>
              <Tooltip title="Card Grid View"><GridViewIcon sx={{ fontSize: 17 }} /></Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="outlined"
            size="small"
            startIcon={<UploadIcon sx={{ fontSize: 16 }} />}
            onClick={() => setImportOpen(true)}
            sx={{
              borderColor: brandColors.pastelLilac,
              color: brandColors.electricViolet,
              bgcolor: '#FFFFFF',
              '&:hover': { borderColor: brandColors.electricViolet, bgcolor: brandColors.tintMist },
              borderRadius: 2,
              px: { xs: 1.5, sm: 2 },
              py: 0.7,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              flex: { xs: 1, sm: 'none' },
            }}
          >
            Import
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              resetForm();
              setAddOpen(true);
            }}
            sx={{
              bgcolor: brandColors.electricViolet,
              '&:hover': { bgcolor: brandColors.royalIndigo },
              borderRadius: 2,
              px: { xs: 1.5, sm: 2.2 },
              py: 0.7,
              whiteSpace: 'nowrap',
              flex: { xs: 1, sm: 'none' },
            }}
          >
            Add Company
          </Button>
        </Box>
      </Box>

      {/* Filter & Search Bar */}
      <Card sx={{ p: { xs: 1.4, sm: 2 }, mb: { xs: 2, sm: 3 }, border: '1px solid #ECE4F7' }}>
        <TextField
          placeholder="Search companies by name or domain..."
          size="small"
          fullWidth={isMobile}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 340 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: brandColors.lavender }} />
              </InputAdornment>
            ),
            endAdornment: search ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearch('')}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
        />
      </Card>

      {isMobile || viewMode === 'grid' ? (
        <Grid container spacing={2}>
          {companies.map((c) => (
            <Grid item xs={12} sm={6} md={4} key={c.id}>
              <Card
                onClick={() => {
                  setPreviewCompany(c);
                  prefetchCompanyDetails(c.id);
                }}
                sx={{
                  p: 2,
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  '&:hover': { borderColor: brandColors.electricViolet, transform: 'translateY(-2px)' },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.2 }}>
                  <Avatar sx={{ bgcolor: brandColors.tintMist, color: brandColors.electricViolet, fontWeight: 700 }}>
                    {c.name?.[0]?.toUpperCase() || 'B'}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight} noWrap>
                      {c.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {c.industry || 'General'} {c.domain ? `• ${c.domain}` : ''}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                  <Chip
                    icon={<PeopleIcon sx={{ fontSize: '14px !important' }} />}
                    label={`${c.contactCount || 0} People`}
                    size="small"
                    sx={{ bgcolor: brandColors.tintMist, color: brandColors.electricViolet, fontWeight: 600, fontSize: '0.7rem' }}
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }} onClick={(e) => e.stopPropagation()}>
                    {c.phone && (
                      <Tooltip title={`Call ${c.phone}`}>
                        <IconButton
                          size="small"
                          component="a"
                          href={`tel:${c.phone}`}
                          sx={{ bgcolor: '#DCFCE7', color: '#15803D', p: 0.5, '&:hover': { bgcolor: '#BBF7D0' } }}
                        >
                          <PhoneIcon sx={{ fontSize: 15 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Typography variant="caption" color="text.secondary">
                      {c.size || '—'}
                    </Typography>
                  </Box>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
      /* Companies Table */
      <Card sx={{ border: '1px solid #ECE4F7' }}>
        <TableContainer>
          <Table size="medium">
            <TableHead sx={{ bgcolor: brandColors.canvasBg }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight, py: 1.8 }}>Company Name</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Domain</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Industry</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Contacts</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Owner</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: brandColors.midnight }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from(new Array(4)).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton variant="text" width={160} height={24} /></TableCell>
                    <TableCell><Skeleton variant="text" width={140} height={24} /></TableCell>
                    <TableCell><Skeleton variant="text" width={120} height={24} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={60} height={24} /></TableCell>
                    <TableCell><Skeleton variant="text" width={100} height={24} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={40} height={24} /></TableCell>
                  </TableRow>
                ))
              ) : companies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <BusinessIcon sx={{ fontSize: 48, color: brandColors.pastelLilac, mb: 1 }} />
                    <Typography variant="subtitle1" fontWeight={600} color={brandColors.midnight}>
                      No companies found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {search ? `No results for "${search}"` : 'Add an account or import your customer companies.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                companies.map((c) => (
                  <TableRow
                    key={c.id}
                    hover
                    sx={{ cursor: 'pointer', '&:hover': { bgcolor: '#FAF8FD' } }}
                    onClick={() => navigate(`/companies/${c.id}`)}
                  >
                    <TableCell sx={{ fontWeight: 600, color: brandColors.midnight }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <BusinessIcon sx={{ color: brandColors.electricViolet, fontSize: 20 }} />
                        <Typography variant="subtitle2" fontWeight={700}>
                          {c.name}
                        </Typography>
                        <Tooltip
                          placement="right-start"
                          arrow
                          componentsProps={{
                            tooltip: {
                              sx: {
                                bgcolor: '#FFFFFF',
                                color: brandColors.midnight,
                                border: '1px solid #ECE4F7',
                                boxShadow: '0 12px 32px rgba(11, 7, 32, 0.14)',
                                borderRadius: 2.5,
                                p: 2,
                                maxWidth: 340,
                                minWidth: 270,
                              },
                            },
                            arrow: {
                              sx: { color: '#FFFFFF' },
                            },
                          }}
                          title={
                            <Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
                                <Box>
                                  <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight}>
                                    {c.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {c.industry || 'No industry set'}
                                  </Typography>
                                </Box>
                                {c.domain && (
                                  <Chip
                                    label={c.domain}
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: '0.66rem',
                                      fontWeight: 600,
                                      bgcolor: brandColors.tintMist,
                                      color: brandColors.electricViolet,
                                    }}
                                  />
                                )}
                              </Box>

                              <Divider sx={{ borderColor: '#ECE4F7', my: 1 }} />

                              <Grid container spacing={1} sx={{ mb: 1 }}>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem', fontWeight: 700 }}>
                                    COMPANY SIZE
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                                    {c.size || '—'}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem', fontWeight: 700 }}>
                                    PHONE
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                                    {c.phone || '—'}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem', fontWeight: 700 }}>
                                    LOCATION
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                                    {[c.city, c.country].filter(Boolean).join(', ') || '—'}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem', fontWeight: 700 }}>
                                    ANNUAL REVENUE
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                                    {c.annualRevenue ? formatCurrency(c.annualRevenue, workspace?.currency) : '—'}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem', fontWeight: 700 }}>
                                    ACCOUNT OWNER
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                                    {c.ownerName || 'Admin User'}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem', fontWeight: 700 }}>
                                    CREATED ON
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                                    {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                                  </Typography>
                                </Grid>
                              </Grid>

                              {(() => {
                                const cached = companyPreviewCache[c.id];
                                const peopleCount = cached ? cached.contacts.length : (c.contactCount || 0);
                                const dealsCount = cached ? cached.deals.length : null;
                                return (
                                  <Box sx={{ pt: 0.8, borderTop: '1px dashed #ECE4F7' }}>
                                    <Typography variant="caption" fontWeight={700} color={brandColors.electricViolet} display="block">
                                      People ({peopleCount}){dealsCount !== null ? ` • Active Deals (${dealsCount})` : ''}
                                    </Typography>
                                    {cached?.contacts?.slice(0, 2).map((p: any) => (
                                      <Typography key={p.id} variant="caption" color="text.secondary" display="block" noWrap>
                                        • {p.firstName} {p.lastName} {p.jobTitle ? `(${p.jobTitle})` : ''}
                                      </Typography>
                                    ))}
                                  </Box>
                                );
                              })()}
                            </Box>
                          }
                        >
                          <IconButton
                            size="small"
                            onMouseEnter={() => prefetchCompanyDetails(c.id)}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/companies/${c.id}`);
                            }}
                            sx={{
                              p: 0.35,
                              color: brandColors.lavender,
                              '&:hover': {
                                color: brandColors.electricViolet,
                                bgcolor: brandColors.tintMist,
                              },
                            }}
                          >
                            <EyeIcon sx={{ fontSize: 17 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {c.domain ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                          <DomainIcon sx={{ fontSize: 15, color: brandColors.lavender }} />
                          <Typography variant="body2" color={brandColors.midnight}>
                            {c.domain}
                          </Typography>
                        </Box>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {c.industry || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={<PeopleIcon sx={{ fontSize: '14px !important' }} />}
                        label={`${c.contactCount || 0} People`}
                        size="small"
                        sx={{
                          bgcolor: brandColors.tintMist,
                          color: brandColors.electricViolet,
                          border: `1px solid ${brandColors.pastelLilac}`,
                          fontWeight: 600,
                          fontSize: '0.72rem',
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {c.ownerName}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Quick Preview">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setPreviewCompany(c);
                            prefetchCompanyDetails(c.id);
                          }}
                          sx={{ color: '#64748B', '&:hover': { color: brandColors.electricViolet } }}
                        >
                          <EyeIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="View Detail">
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/companies/${c.id}`)}
                          sx={{ color: brandColors.electricViolet }}
                        >
                          <OpenIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
      )}

      {/* Bigin Company Quick-Preview Slide-Over Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(previewCompany)}
        onClose={() => setPreviewCompany(null)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 2.5 } }}
      >
        {previewCompany && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{ width: 44, height: 44, bgcolor: brandColors.electricViolet, fontWeight: 700 }}>
                  {previewCompany.name?.[0]?.toUpperCase() || 'C'}
                </Avatar>
                <Box>
                  <Typography variant="h6" fontWeight={800} color={brandColors.midnight}>
                    {previewCompany.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {previewCompany.industry || 'No industry'} {previewCompany.domain ? `• ${previewCompany.domain}` : ''}
                  </Typography>
                </Box>
              </Box>
              <IconButton size="small" onClick={() => setPreviewCompany(null)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" fontWeight={700} color="#64748B" textTransform="uppercase">
                Linked Contacts ({companyPreviewCache[previewCompany.id]?.contacts?.length ?? previewCompany.contactCount ?? 0})
              </Typography>
              <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                {(companyPreviewCache[previewCompany.id]?.contacts || []).slice(0, 4).map((ct: any) => (
                  <Box key={ct.id} sx={{ p: 1, borderRadius: 1.5, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <Typography variant="body2" fontWeight={600}>{ct.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{ct.email || ct.jobTitle || 'Contact'}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
            <Box sx={{ mb: 3 }}>
              <Typography variant="caption" fontWeight={700} color="#64748B" textTransform="uppercase">
                Linked Deals ({companyPreviewCache[previewCompany.id]?.deals?.length ?? 0})
              </Typography>
              <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                {(companyPreviewCache[previewCompany.id]?.deals || []).slice(0, 4).map((dl: any) => (
                  <Box key={dl.id} sx={{ p: 1, borderRadius: 1.5, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" fontWeight={600}>{dl.name}</Typography>
                    <Typography variant="body2" fontWeight={700} color={brandColors.electricViolet}>
                      {formatCurrency(dl.amount || 0, workspace?.currency)}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
            <Button
              variant="contained"
              fullWidth
              endIcon={<OpenIcon />}
              onClick={() => navigate(`/companies/${previewCompany.id}`)}
            >
              Open Full Company Profile
            </Button>
          </Box>
        )}
      </Drawer>

      {/* Add Company Dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleAddCompany}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>
            Add New Company
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {addError && <Alert severity="error">{addError}</Alert>}

            <TextField
              label="Company Name"
              required
              fullWidth
              size="small"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Corporation"
            />

            <TextField
              label="Company Domain or Website"
              fullWidth
              size="small"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="e.g. acme.com"
              helperText="Contacts with matching email domain will auto-link to this account"
            />

            <TextField
              label="Industry"
              fullWidth
              size="small"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. Cloud Software / SaaS"
            />

            <TextField
              label="Phone Number"
              fullWidth
              size="small"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <TextField
              label="Number of Employees"
              fullWidth
              size="small"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              placeholder="e.g. 25 or 50-100"
            />

            <TextField
              select
              label="Account Owner"
              fullWidth
              size="small"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
            >
              <MenuItem value="">Current User (Default)</MenuItem>
              {members.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Account Owner Type"
              fullWidth
              size="small"
              value={ownerType}
              onChange={(e) => setOwnerType(e.target.value)}
              placeholder="e.g. Account Executive, Sales Manager, Partner"
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setAddOpen(false)} disabled={addLoading} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={addLoading}
              sx={{ minWidth: 146, bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
            >
              {addLoading ? <CircularProgress size={20} color="inherit" /> : 'Create Company'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <BulkImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        defaultEntity="companies"
        onImportSuccess={() => fetchCompanies()}
      />
    </Box>
  );
};
