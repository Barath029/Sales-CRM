import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  TextField,
  Button,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
} from '@mui/material';
import { PersonAdd as PersonAddIcon } from '@mui/icons-material';
import api from '../../core/api/client';
import { useAuth } from '../../core/auth/AuthContext';
import { brandColors } from '../../core/theme/theme';
import { CurrencySelect } from '../../shared/components/CurrencySelect';

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

export const WorkspaceSettingsPage: React.FC = () => {
  const { workspace, role, updateWorkspaceState } = useAuth();

  const [name, setName] = useState(workspace?.name || '');
  const [currency, setCurrency] = useState(workspace?.currency || 'USD');
  const [timezone, setTimezone] = useState(workspace?.timezone || 'UTC');
  const [members, setMembers] = useState<Member[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Password security state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('sales_rep');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => {
    if (workspace) {
      setName(workspace.name);
      setCurrency(workspace.currency);
      setTimezone(workspace.timezone);
    }
    loadMembers();
  }, [workspace]);

  const loadMembers = async () => {
    setLoadingMembers(true);
    try {
      const res = await api.get('/workspaces/members');
      setMembers(res.data.members);
    } catch (err) {
      console.error('Failed to load members:', err);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveLoading(true);
    setSuccessMsg(null);
    try {
      await api.patch('/workspaces/current', { name, currency, timezone });
      updateWorkspaceState({ name, currency, timezone });
      setSuccessMsg('Workspace settings saved successfully.');
    } catch (err: any) {
      console.error('Failed to update workspace:', err);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    setPwLoading(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setPwSuccess('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPwError(err.response?.data?.error || 'Failed to update password');
    } finally {
      setPwLoading(false);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);
    setInviteLoading(true);

    try {
      await api.post('/workspaces/members/invite', {
        name: inviteName,
        email: inviteEmail,
        role: inviteRole,
      });

      setInviteOpen(false);
      setInviteName('');
      setInviteEmail('');
      setInviteRole('sales_rep');
      loadMembers();
    } catch (err: any) {
      setInviteError(err.response?.data?.error || 'Failed to invite user');
    } finally {
      setInviteLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      <Box sx={{ mb: 3.5 }}>
        <Typography variant="h4" fontWeight={700} color={brandColors.midnight}>
          Workspace Settings
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
          Manage workspace profile, localized currencies, business rules, and team access.
        </Typography>
      </Box>

      {successMsg && (
        <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2 }}>
          {successMsg}
        </Alert>
      )}

      {/* General Settings Card */}
      <Card sx={{ mb: 3.5, border: '1px solid #ECE4F7' }}>
        <CardHeader
          title="General Configuration"
          titleTypographyProps={{ variant: 'h6', fontWeight: 700, color: brandColors.midnight }}
        />
        <Divider sx={{ borderColor: '#ECE4F7' }} />
        <CardContent sx={{ p: 3 }}>
          <Box component="form" onSubmit={handleSaveSettings} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Workspace Name"
                  fullWidth
                  size="small"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={role !== 'admin'}
                />
              </Grid>
              <Grid item xs={12} sm={5}>
                <CurrencySelect
                  label="Default Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  disabled={role !== 'admin'}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  label="Timezone"
                  fullWidth
                  size="small"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  disabled={role !== 'admin'}
                />
              </Grid>
            </Grid>

            {role === 'admin' && (
              <Box sx={{ mt: 1, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={saveLoading}
                  sx={{
                    bgcolor: brandColors.electricViolet,
                    '&:hover': { bgcolor: brandColors.royalIndigo },
                    px: 3,
                  }}
                >
                  {saveLoading ? <CircularProgress size={20} color="inherit" /> : 'Save Changes'}
                </Button>
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>

      {/* Team Members Card */}
      <Card sx={{ border: '1px solid #ECE4F7' }}>
        <CardHeader
          title="Team Members & Roles"
          titleTypographyProps={{ variant: 'h6', fontWeight: 700, color: brandColors.midnight }}
          action={
            role === 'admin' && (
              <Button
                variant="contained"
                size="small"
                startIcon={<PersonAddIcon />}
                onClick={() => setInviteOpen(true)}
                sx={{
                  bgcolor: brandColors.electricViolet,
                  '&:hover': { bgcolor: brandColors.royalIndigo },
                  borderRadius: 2,
                }}
              >
                Invite Member
              </Button>
            )
          }
        />
        <Divider sx={{ borderColor: '#ECE4F7' }} />
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ bgcolor: brandColors.canvasBg }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight, py: 1.5 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Role</TableCell>
                <TableCell sx={{ fontWeight: 700, color: brandColors.midnight }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loadingMembers ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={24} sx={{ color: brandColors.electricViolet }} />
                  </TableCell>
                </TableRow>
              ) : members.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No members found.
                  </TableCell>
                </TableRow>
              ) : (
                members.map((m) => (
                  <TableRow key={m.id} hover sx={{ '&:hover': { bgcolor: brandColors.tintMist } }}>
                    <TableCell sx={{ fontWeight: 600, color: brandColors.midnight, py: 1.5 }}>{m.name}</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>{m.email}</TableCell>
                    <TableCell>
                      <Chip
                        label={m.role.replace('_', ' ').toUpperCase()}
                        size="small"
                        sx={{
                          bgcolor: brandColors.tintMist,
                          color: brandColors.electricViolet,
                          border: `1px solid ${brandColors.pastelLilac}`,
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={m.status.toUpperCase()}
                        size="small"
                        variant="outlined"
                        color={m.status === 'active' ? 'success' : 'warning'}
                        sx={{ fontSize: '0.7rem', fontWeight: 600 }}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Account Security & Console Protections */}
      <Card sx={{ mb: 3.5, border: '1px solid #ECE4F7' }}>
        <CardHeader
          title="Account Security & Protection"
          subheader="Manage your password and view active security firewalls"
          titleTypographyProps={{ variant: 'h6', fontWeight: 700, color: brandColors.midnight }}
        />
        <Divider sx={{ borderColor: '#ECE4F7' }} />
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
            {[
              'JWT Bearer Auth',
              'Supabase SSL/TLS',
              'API & Auth Rate Limiting',
              'CSP & Security Headers',
              'Console Self-XSS Shield',
            ].map((badge) => (
              <Chip
                key={badge}
                label={badge}
                size="small"
                sx={{
                  bgcolor: '#F0FDF4',
                  color: '#166534',
                  border: '1px solid #BBF7D0',
                  fontWeight: 600,
                  fontSize: '0.72rem',
                }}
              />
            ))}
          </Box>

          {pwError && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
              {pwError}
            </Alert>
          )}
          {pwSuccess && (
            <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
              {pwSuccess}
            </Alert>
          )}

          <Box component="form" onSubmit={handleChangePassword}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Current Password"
                  type="password"
                  required
                  fullWidth
                  size="small"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="New Password (min 8 chars)"
                  type="password"
                  required
                  fullWidth
                  size="small"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Confirm New Password"
                  type="password"
                  required
                  fullWidth
                  size="small"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Grid>
            </Grid>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                type="submit"
                variant="contained"
                disabled={pwLoading}
                sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo }, textTransform: 'none', fontWeight: 700 }}
              >
                {pwLoading ? <CircularProgress size={20} color="inherit" /> : 'Update Password'}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Invite Member Dialog */}
      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            border: '1px solid #ECE4F7',
          },
        }}
      >
        <Box component="form" onSubmit={handleInviteSubmit}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>Invite Team Member</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.2, pt: '16px !important' }}>
            {inviteError && <Alert severity="error">{inviteError}</Alert>}
            <TextField
              label="Full Name"
              required
              fullWidth
              size="small"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
            />
            <TextField
              label="Email Address"
              type="email"
              required
              fullWidth
              size="small"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <TextField
              select
              label="Role"
              fullWidth
              size="small"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              <MenuItem value="admin">Admin (Full Access)</MenuItem>
              <MenuItem value="sales_manager">Sales Manager (Team Records & Reports)</MenuItem>
              <MenuItem value="sales_rep">Sales Rep (Own Records & Work Leads)</MenuItem>
              <MenuItem value="viewer">Viewer (Read-Only)</MenuItem>
            </TextField>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setInviteOpen(false)} color="inherit" sx={{ fontWeight: 600 }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={inviteLoading}
              sx={{
                bgcolor: brandColors.electricViolet,
                '&:hover': { bgcolor: brandColors.royalIndigo },
                px: 2.5,
              }}
            >
              {inviteLoading ? <CircularProgress size={20} color="inherit" /> : 'Send Invite'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};
