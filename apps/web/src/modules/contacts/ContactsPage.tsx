import React, { useState, useEffect, useRef } from 'react';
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
  MenuItem,
  Select,
  CircularProgress,
  Skeleton,
  Alert,
  IconButton,
  Tooltip,
  Checkbox,
  Drawer,
  Avatar,
  Divider,
  ToggleButtonGroup,
  ToggleButton,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Close as CloseIcon,
  OpenInNew as OpenIcon,
  CloudUpload as UploadIcon,
  VisibilityOutlined as PreviewIcon,
  ViewList as ListViewIcon,
  GridView as GridViewIcon,
  Download as ExportIcon,
  EmailOutlined as EmailIcon,
  PhoneOutlined as PhoneIcon,
  ChevronLeft as CollapseIcon,
  ChevronRight as ExpandIcon,
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { BulkImportDialog } from '../../shared/components/BulkImportDialog';

const STAGES = ['All', 'Lead', 'Qualified', 'Customer', 'Lost / Inactive'];

export const ContactsPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [searchParams, setSearchParams] = useSearchParams();
  const { workspace } = useAuth();

  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStage, setSelectedStage] = useState('All');
  const [importOpen, setImportOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [smartViewsOpen, setSmartViewsOpen] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewContact, setPreviewContact] = useState<any | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  // Quick add state
  const [addOpen, setAddOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [lifecycleStage, setLifecycleStage] = useState('Lead');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<any>(null);

  useEffect(() => {
    fetchContacts();
  }, [search, selectedStage]);

  useEffect(() => {
    if (searchParams.get('quickAdd') === '1') {
      resetAddForm();
      setAddOpen(true);
      searchParams.delete('quickAdd');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const onImported = () => fetchContacts();
    window.addEventListener('crm:data-imported', onImported);
    return () => window.removeEventListener('crm:data-imported', onImported);
  }, []);

  const fetchContacts = async () => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setLoading(true);
    try {
      const params: any = { limit: 500 };
      if (search) params.search = search;
      if (selectedStage !== 'All') params.stage = selectedStage;

      const res = await api.get('/contacts', { params, signal: controller.signal });
      if (!controller.signal.aborted) {
        setContacts(res.data.contacts || []);
      }
    } catch (err: any) {
      if (controller.signal.aborted || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      console.error('Failed to load contacts:', err);
    } finally {
      if (fetchAbortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setDuplicateWarning(null);
    setAddLoading(true);

    try {
      const res = await api.post('/contacts', {
        firstName,
        lastName,
        email,
        phone,
        jobTitle,
        lifecycleStage,
      });

      setAddOpen(false);
      resetAddForm();
      fetchContacts();
      // Navigate to the newly created contact
      if (res.data.contact?.id) {
        navigate(`/contacts/${res.data.contact.id}`);
      }
    } catch (err: any) {
      if (err.response?.status === 409 && err.response?.data?.existingContact) {
        setDuplicateWarning(err.response.data.existingContact);
      } else {
        setAddError(err.response?.data?.error || 'Failed to create contact');
      }
    } finally {
      setAddLoading(false);
    }
  };

  const resetAddForm = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setJobTitle('');
    setLifecycleStage('Lead');
    setAddError(null);
    setDuplicateWarning(null);
  };

  const handleStageChange = async (contactId: string, nextStage: string) => {
    const previous = contacts;
    setContacts((prev) =>
      selectedStage !== 'All' && nextStage !== selectedStage
        ? prev.filter((item) => item.id !== contactId)
        : prev.map((item) => (item.id === contactId ? { ...item, lifecycleStage: nextStage } : item))
    );
    try {
      await api.patch(`/contacts/${contactId}`, { lifecycleStage: nextStage });
    } catch (err) {
      console.error('Failed to update lifecycle stage:', err);
      setContacts(previous);
    }
  };

  const stageColor = (stage: string) => {
    switch (stage) {
      case 'Lead':
        return { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' };
      case 'Qualified':
        return { bg: brandColors.tintMist, text: brandColors.electricViolet, border: brandColors.pastelLilac };
      case 'Customer':
        return { bg: '#DCFCE7', text: '#166534', border: '#BBF7D0' };
      case 'Lost / Inactive':
        return { bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
      default:
        return { bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' };
    }
  };

  const visibleContacts =
    selectedStage === 'All' ? contacts : contacts.filter((c) => c.lifecycleStage === selectedStage);

  const toggleSelectAll = () => {
    if (selectedIds.length === visibleContacts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleContacts.map((c) => c.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleExportSelectedCsv = () => {
    const rows = visibleContacts.filter((c) => selectedIds.includes(c.id));
    const csvHeader = 'Name,Email,Phone,Company,Stage\n';
    const csvBody = rows
      .map((r) =>
        [r.name, r.email || '', r.phone || '', r.companyName || '', r.lifecycleStage || 'Lead']
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([csvHeader + csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contacts_export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ display: 'flex', gap: 1.5, width: '100%', minHeight: 'calc(100vh - 82px)' }}>
      {/* Bigin Left Smart Views Sidebar */}
      {smartViewsOpen && (
        <Card
          sx={{
            width: 210,
            flexShrink: 0,
            border: '1px solid #E2E8F0',
            p: 1.5,
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignSelf: 'flex-start',
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" sx={{ fontSize: '0.68rem' }}>
                Smart Views
              </Typography>
              <IconButton size="small" onClick={() => setSmartViewsOpen(false)} sx={{ p: 0.3 }}>
                <CollapseIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {STAGES.map((st) => {
                const active = selectedStage === st;
                const count =
                  st === 'All' ? contacts.length : contacts.filter((c) => c.lifecycleStage === st).length;
                return (
                  <Box
                    key={st}
                    onClick={() => setSelectedStage(st)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 1.2,
                      py: 0.75,
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      bgcolor: active ? brandColors.tintMist : 'transparent',
                      color: active ? brandColors.royalIndigo : brandColors.midnight,
                      border: active ? `1px solid ${brandColors.pastelLilac}` : '1px solid transparent',
                      '&:hover': { bgcolor: active ? brandColors.tintMist : '#F8FAFC' },
                    }}
                  >
                    <Typography variant="body2" fontWeight={active ? 700 : 500} sx={{ fontSize: '0.78rem' }}>
                      {st === 'All' ? 'All Contacts' : st}
                    </Typography>
                    <Chip
                      label={count}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        bgcolor: active ? '#FFFFFF' : '#F1F5F9',
                        color: active ? brandColors.electricViolet : '#64748B',
                      }}
                    />
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Card>
      )}

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {!smartViewsOpen && (
              <Tooltip title="Show Smart Views">
                <IconButton size="small" onClick={() => setSmartViewsOpen(true)} sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                  <ExpandIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            <Box>
              <Typography variant="h6" fontWeight={800} color={brandColors.midnight} sx={{ fontSize: '1.25rem', lineHeight: 1.2 }}>
                Contacts
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {visibleContacts.length} {visibleContacts.length === 1 ? 'contact' : 'contacts'} in {selectedStage === 'All' ? 'All Views' : selectedStage}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, v) => v && setViewMode(v)}
              size="small"
              sx={{ height: 32, bgcolor: '#FFFFFF', display: { xs: 'none', md: 'inline-flex' } }}
            >
              <ToggleButton value="table" sx={{ px: 1 }}>
                <Tooltip title="List View"><ListViewIcon sx={{ fontSize: 17 }} /></Tooltip>
              </ToggleButton>
              <ToggleButton value="grid" sx={{ px: 1 }}>
                <Tooltip title="Card View"><GridViewIcon sx={{ fontSize: 17 }} /></Tooltip>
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
                borderRadius: 2,
                px: 1.5,
                fontWeight: 600,
              }}
            >
              Import
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 16 }} />}
              onClick={() => {
                resetAddForm();
                setAddOpen(true);
              }}
              sx={{ borderRadius: 2, px: 2 }}
            >
              + Contact
            </Button>
          </Box>
        </Box>

        {/* Search & Bulk Action Bar */}
        <Card sx={{ p: 1.4, mb: 2, border: '1px solid #E2E8F0' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
            <TextField
              placeholder="Search by name, email, or phone..."
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: { xs: '100%', sm: 300 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: brandColors.electricViolet, fontSize: 18 }} />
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

            {selectedIds.length > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: brandColors.tintMist, px: 1.5, py: 0.5, borderRadius: 2 }}>
                <Typography variant="caption" fontWeight={700} color={brandColors.royalIndigo}>
                  {selectedIds.length} selected
                </Typography>
                <Button size="small" startIcon={<ExportIcon sx={{ fontSize: 14 }} />} onClick={handleExportSelectedCsv} sx={{ fontSize: '0.72rem', py: 0.2 }}>
                  Export CSV
                </Button>
                <Button size="small" onClick={() => setSelectedIds([])} sx={{ fontSize: '0.72rem', py: 0.2, color: '#64748B' }}>
                  Clear
                </Button>
              </Box>
            )}
          </Box>

          {/* Mobile Horizontal Stage Filter Pills */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 0.8, overflowX: 'auto', mt: 1.2, pb: 0.3 }}>
            {STAGES.map((st) => {
              const active = selectedStage === st;
              return (
                <Chip
                  key={st}
                  label={st === 'All' ? 'All' : st}
                  size="small"
                  onClick={() => setSelectedStage(st)}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    flexShrink: 0,
                    bgcolor: active ? brandColors.electricViolet : '#F8FAFC',
                    color: active ? '#FFFFFF' : brandColors.midnight,
                    border: `1px solid ${active ? brandColors.electricViolet : '#E2E8F0'}`,
                    '&:hover, &:focus, &.MuiChip-clickable:hover': {
                      bgcolor: active ? brandColors.royalIndigo : brandColors.tintMist,
                      color: active ? '#FFFFFF' : brandColors.electricViolet,
                    },
                  }}
                />
              );
            })}
          </Box>
        </Card>

        {isMobile || viewMode === 'grid' ? (
          <Grid container spacing={1.8}>
            {visibleContacts.map((c) => {
              const badge = stageColor(c.lifecycleStage);
              return (
                <Grid item xs={12} sm={6} md={4} key={c.id}>
                  <Card
                    onClick={() => setPreviewContact(c)}
                    sx={{
                      p: 2,
                      border: '1px solid #E2E8F0',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      '&:hover': { borderColor: brandColors.electricViolet, transform: 'translateY(-2px)' },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, minWidth: 0 }}>
                        <Avatar sx={{ bgcolor: brandColors.tintMist, color: brandColors.electricViolet, fontWeight: 700, width: 36, height: 36, fontSize: '0.85rem' }}>
                          {c.name?.[0]?.toUpperCase() || 'C'}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight} noWrap>
                            {c.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {c.jobTitle || c.companyName || 'Contact'}
                          </Typography>
                        </Box>
                      </Box>
                      <Chip label={c.lifecycleStage || 'Lead'} size="small" sx={{ height: 20, fontSize: '0.66rem', fontWeight: 700, bgcolor: badge.bg, color: badge.text, flexShrink: 0 }} />
                    </Box>
                    <Typography variant="caption" display="block" color="text.secondary" noWrap>
                      {c.email || 'No email'}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        {c.phone || 'No phone'}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.6 }} onClick={(e) => e.stopPropagation()}>
                        {c.phone && (
                          <Tooltip title={`Call ${c.phone}`}>
                            <IconButton
                              size="small"
                              component="a"
                              href={`tel:${c.phone}`}
                              sx={{ bgcolor: '#DCFCE7', color: '#15803D', p: 0.6, '&:hover': { bgcolor: '#BBF7D0' } }}
                            >
                              <PhoneIcon sx={{ fontSize: 15 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        {c.email && (
                          <Tooltip title={`Email ${c.email}`}>
                            <IconButton
                              size="small"
                              component="a"
                              href={`mailto:${c.email}`}
                              sx={{ bgcolor: brandColors.tintMist, color: brandColors.electricViolet, p: 0.6 }}
                            >
                              <EmailIcon sx={{ fontSize: 15 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </Box>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        ) : (
        /* Contacts Table */
        <Card sx={{ border: '1px solid #E2E8F0' }}>
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: brandColors.canvasBg }}>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={visibleContacts.length > 0 && selectedIds.length === visibleContacts.length}
                      indeterminate={selectedIds.length > 0 && selectedIds.length < visibleContacts.length}
                      onChange={toggleSelectAll}
                    />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: brandColors.midnight, py: 1.4 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Email & Phone</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Company</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Lifecycle Stage</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Owner</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: brandColors.midnight }}>Actions</TableCell>
                </TableRow>
              </TableHead>
            <TableBody>
              {loading ? (
                // Skeletons while loading
                Array.from(new Array(5)).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton variant="text" width={140} height={24} /></TableCell>
                    <TableCell><Skeleton variant="text" width={180} height={24} /></TableCell>
                    <TableCell><Skeleton variant="text" width={120} height={24} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={80} height={24} /></TableCell>
                    <TableCell><Skeleton variant="text" width={100} height={24} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={40} height={24} /></TableCell>
                  </TableRow>
                ))
              ) : contacts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <PersonIcon sx={{ fontSize: 48, color: brandColors.pastelLilac, mb: 1 }} />
                    <Typography variant="subtitle1" fontWeight={600} color={brandColors.midnight}>
                      No contacts found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {search ? `No results matching "${search}"` : 'Get started by creating your first lead or customer.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                (selectedStage === 'All'
                  ? contacts
                  : contacts.filter((c) => c.lifecycleStage === selectedStage)
                ).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <PersonIcon sx={{ fontSize: 48, color: brandColors.pastelLilac, mb: 1 }} />
                      <Typography variant="subtitle1" fontWeight={600} color={brandColors.midnight}>
                        No contacts in {selectedStage}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  (selectedStage === 'All'
                    ? contacts
                    : contacts.filter((c) => c.lifecycleStage === selectedStage)
                  ).map((c) => {
                  const badge = stageColor(c.lifecycleStage);
                  return (
                    <TableRow
                      key={c.id}
                      hover
                      selected={selectedIds.includes(c.id)}
                      sx={{ cursor: 'pointer', '&:hover': { bgcolor: '#F8FAFC' } }}
                      onClick={() => setPreviewContact(c)}
                    >
                      <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          size="small"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleSelectOne(c.id)}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, color: brandColors.midnight }}>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {c.name}
                        </Typography>
                        {c.jobTitle && (
                          <Typography variant="caption" color="text.secondary">
                            {c.jobTitle}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color={brandColors.midnight}>
                          {c.email || '—'}
                        </Typography>
                        {c.phone && (
                          <Typography variant="caption" color="text.secondary">
                            {c.phone}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {c.companyName ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                            <BusinessIcon sx={{ fontSize: 16, color: brandColors.lavender }} />
                            <Typography variant="body2" fontWeight={500}>
                              {c.companyName}
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            Unlinked
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Select
                          size="small"
                          value={c.lifecycleStage || 'Lead'}
                          onChange={(e) => handleStageChange(c.id, e.target.value)}
                          sx={{
                            height: 28,
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            borderRadius: 4,
                            bgcolor: badge.bg,
                            color: badge.text,
                            '& .MuiOutlinedInput-notchedOutline': {
                              borderColor: badge.border,
                            },
                            '&:hover .MuiOutlinedInput-notchedOutline': {
                              borderColor: badge.text,
                            },
                            '& .MuiSelect-select': {
                              py: 0.35,
                              pl: 1.25,
                              pr: 3,
                            },
                          }}
                        >
                          {STAGES.filter((s) => s !== 'All').map((stageOption) => (
                            <MenuItem key={stageOption} value={stageOption} sx={{ fontSize: '0.78rem', fontWeight: 600 }}>
                              {stageOption}
                            </MenuItem>
                          ))}
                        </Select>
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
                            onClick={() => setPreviewContact(c)}
                            sx={{ color: '#64748B', '&:hover': { color: brandColors.electricViolet } }}
                          >
                            <PreviewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Open Full Profile">
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/contacts/${c.id}`)}
                            sx={{ color: brandColors.electricViolet }}
                          >
                            <OpenIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
                )
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
        )}
      </Box>

      {/* Bigin Quick-Preview Slide-Over Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(previewContact)}
        onClose={() => setPreviewContact(null)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 400 }, p: 2.5 } }}
      >
        {previewContact && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{ width: 44, height: 44, bgcolor: brandColors.electricViolet, fontWeight: 700 }}>
                  {previewContact.name?.[0]?.toUpperCase() || 'C'}
                </Avatar>
                <Box>
                  <Typography variant="h6" fontWeight={800} color={brandColors.midnight}>
                    {previewContact.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {previewContact.jobTitle || 'Contact'} {previewContact.companyName ? `at ${previewContact.companyName}` : ''}
                  </Typography>
                </Box>
              </Box>
              <IconButton size="small" onClick={() => setPreviewContact(null)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4, mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <EmailIcon sx={{ fontSize: 18, color: brandColors.electricViolet }} />
                <Typography variant="body2">{previewContact.email || 'No email'}</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PhoneIcon sx={{ fontSize: 18, color: brandColors.electricViolet }} />
                <Typography variant="body2">{previewContact.phone || 'No phone'}</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BusinessIcon sx={{ fontSize: 18, color: '#EC4899' }} />
                <Typography variant="body2">{previewContact.companyName || 'Unlinked'}</Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              fullWidth
              endIcon={<OpenIcon />}
              onClick={() => navigate(`/contacts/${previewContact.id}`)}
            >
              Open Full Contact Profile
            </Button>
          </Box>
        )}
      </Drawer>

      {/* Quick Add Dialog (Minimal required: Name + Email or Phone) */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleQuickAdd}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>
            Quick Add Contact
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {addError && <Alert severity="error">{addError}</Alert>}

            {duplicateWarning && (
              <Alert
                severity="warning"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => {
                      setAddOpen(false);
                      navigate(`/contacts/${duplicateWarning.id}`);
                    }}
                  >
                    View
                  </Button>
                }
              >
                Existing contact found: <strong>{duplicateWarning.name}</strong> ({duplicateWarning.email})
              </Alert>
            )}

            <Grid container spacing={1.5}>
              <Grid item xs={6}>
                <TextField
                  label="First Name"
                  required
                  fullWidth
                  size="small"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Last Name"
                  fullWidth
                  size="small"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </Grid>
            </Grid>

            <TextField
              label="Email Address"
              type="email"
              fullWidth
              size="small"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. alex@company.com"
              helperText="Company domain will be automatically linked if recognized"
            />

            <TextField
              label="Phone Number"
              fullWidth
              size="small"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <TextField
              label="Job Title"
              fullWidth
              size="small"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. VP of Sales"
            />

            <TextField
              select
              label="Category / Lifecycle Stage"
              fullWidth
              size="small"
              value={lifecycleStage}
              onChange={(e) => setLifecycleStage(e.target.value)}
            >
              {STAGES.filter((s) => s !== 'All').map((stageOption) => (
                <MenuItem key={stageOption} value={stageOption}>
                  {stageOption}
                </MenuItem>
              ))}
            </TextField>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setAddOpen(false)} disabled={addLoading} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={addLoading}
              sx={{ minWidth: 140, bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
            >
              {addLoading ? <CircularProgress size={20} color="inherit" /> : 'Create Contact'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <BulkImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        defaultEntity="contacts"
        onImportSuccess={() => fetchContacts()}
      />
    </Box>
  );
};
