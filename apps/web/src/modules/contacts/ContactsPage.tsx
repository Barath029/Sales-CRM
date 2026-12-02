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
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Close as CloseIcon,
  OpenInNew as OpenIcon,
  CloudUpload as UploadIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { BulkImportDialog } from '../../shared/components/BulkImportDialog';

const STAGES = ['All', 'Lead', 'Qualified', 'Customer', 'Lost / Inactive'];

export const ContactsPage: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();

  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStage, setSelectedStage] = useState('All');
  const [importOpen, setImportOpen] = useState(false);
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

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} color={brandColors.midnight}>
            Contacts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your leads, prospects, and customer relationships
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Button
            variant="outlined"
            startIcon={<UploadIcon />}
            onClick={() => setImportOpen(true)}
            sx={{
              borderColor: brandColors.pastelLilac,
              color: brandColors.electricViolet,
              '&:hover': { borderColor: brandColors.electricViolet, bgcolor: brandColors.tintMist },
              borderRadius: 2,
              px: 2,
              fontWeight: 600,
            }}
          >
            Import Contacts
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              resetAddForm();
              setAddOpen(true);
            }}
            sx={{
              bgcolor: brandColors.electricViolet,
              '&:hover': { bgcolor: brandColors.royalIndigo },
              borderRadius: 2,
              px: 2.5,
            }}
          >
            Add Contact
          </Button>
        </Box>
      </Box>

      {/* Filter Bar */}
      <Card sx={{ p: 2, mb: 3, border: '1px solid #ECE4F7' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          {/* 1-Character Instant Search */}
          <TextField
            placeholder="Search by name, email, or phone (from 1st char)..."
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 320, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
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

          {/* Compact Stage Pills */}
          <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', py: 0.5 }}>
            {STAGES.map((st) => {
              const active = selectedStage === st;
              return (
                <Chip
                  key={st}
                  label={st}
                  onClick={() => setSelectedStage(st)}
                  sx={{
                    fontWeight: 600,
                    cursor: 'pointer',
                    bgcolor: active ? brandColors.royalIndigo : '#FAF8FD',
                    color: active ? '#FFFFFF' : brandColors.midnight,
                    border: `1px solid ${active ? brandColors.royalIndigo : '#E8DFF5'}`,
                    '&:hover': {
                      bgcolor: active ? brandColors.royalIndigo : brandColors.tintMist,
                    },
                  }}
                />
              );
            })}
          </Box>
        </Box>
      </Card>

      {/* Contacts Table */}
      <Card sx={{ border: '1px solid #ECE4F7' }}>
        <TableContainer>
          <Table size="medium">
            <TableHead sx={{ bgcolor: brandColors.canvasBg }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight, py: 1.8 }}>Name</TableCell>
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
                      sx={{ cursor: 'pointer', '&:hover': { bgcolor: '#FAF8FD' } }}
                      onClick={() => navigate(`/contacts/${c.id}`)}
                    >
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
                        <Tooltip title="View Detail">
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
            <Button onClick={() => setAddOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={addLoading}
              sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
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
