import React, { useState, useEffect } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Chip,
  Divider,
  Tabs,
  Tab,
  Button,
  TextField,
  List,
  ListItem,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import {
  Close as CloseIcon,
  BusinessOutlined as CompanyIcon,
  PersonOutline as ContactIcon,
  CalendarTodayOutlined as CalendarIcon,
  CheckCircle as CheckIcon,
  DeleteOutline as DeleteIcon,
  Add as AddIcon,
  EventNoteOutlined as ActivityIcon,
} from '@mui/icons-material';
import { brandColors } from '../../core/theme/theme';
import { formatCurrency } from '../../core/utils/currency';
import api from '../../core/api/client';

interface DealDetailDrawerProps {
  deal: any | null;
  stages: any[];
  currency?: string;
  onClose: () => void;
  onMoveStage: (deal: any, targetStageId: string) => void;
  onDeleteDeal?: (dealId: string) => void;
}

export const DealDetailDrawer: React.FC<DealDetailDrawerProps> = ({
  deal,
  stages,
  currency,
  onClose,
  onMoveStage,
  onDeleteDeal,
}) => {
  const [tab, setTab] = useState<'overview' | 'activities'>('overview');
  const [activities, setActivities] = useState<any[]>([]);
  const [loadingActs, setLoadingActs] = useState(false);
  const [noteSubject, setNoteSubject] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (!deal) return;
    setTab('overview');
    setNoteSubject('');
    fetchDealActivities(deal.id);
  }, [deal]);

  const fetchDealActivities = async (dealId: string) => {
    setLoadingActs(true);
    try {
      const res = await api.get('/activities', { params: { filter: 'all' } });
      const all = res.data.activities || [];
      setActivities(all.filter((a: any) => a.dealId === dealId));
    } catch {
      setActivities([]);
    } finally {
      setLoadingActs(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deal || !noteSubject.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const todayIso = new Date().toISOString().split('T')[0];
      const res = await api.post('/activities', {
        type: 'task',
        subject: noteSubject.trim(),
        priority: 'medium',
        dueDate: todayIso,
        dealId: deal.id,
      });
      if (res.data?.activity) {
        setActivities((prev) => [res.data.activity, ...prev]);
      } else {
        await fetchDealActivities(deal.id);
      }
      setNoteSubject('');
    } catch (err) {
      console.error('Failed to add deal activity:', err);
    } finally {
      setSavingNote(false);
    }
  };

  if (!deal) return null;

  const currentStageIdx = stages.findIndex((s) => s.id === deal.stageId);
  const currentStage = stages[currentStageIdx];

  return (
    <Drawer
      anchor="right"
      open={Boolean(deal)}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 460 },
          bgcolor: '#FFFFFF',
          borderLeft: `1px solid ${brandColors.pastelLilac}`,
          boxShadow: '-12px 0 36px rgba(15, 23, 42, 0.14)',
        },
      }}
    >
      {/* Top Header */}
      <Box
        sx={{
          p: 2,
          background: 'linear-gradient(135deg, #F0F9FF 0%, #FFFFFF 60%, #FDF2F8 100%)',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Chip
              label={currentStage?.name || 'Pipeline Deal'}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.68rem',
                fontWeight: 700,
                bgcolor: brandColors.tintMist,
                color: brandColors.royalIndigo,
                borderLeft: `3px solid ${currentStage?.color || brandColors.electricViolet}`,
                mb: 0.8,
              }}
            />
            <Typography variant="h6" fontWeight={800} color={brandColors.midnight} sx={{ lineHeight: 1.25 }}>
              {deal.name}
            </Typography>
            <Typography variant="h6" fontWeight={800} color={brandColors.electricViolet} sx={{ mt: 0.4, fontSize: '1.15rem' }}>
              {formatCurrency(deal.amount || 0, currency)}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {onDeleteDeal && (
              <Tooltip title="Delete deal">
                <IconButton
                  size="small"
                  onClick={() => {
                    onDeleteDeal(deal.id);
                    onClose();
                  }}
                  sx={{ color: '#94A3B8', '&:hover': { color: '#DC2626', bgcolor: '#FEE2E2' } }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            <IconButton size="small" onClick={onClose}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        {/* Bigin Interactive Stage Progress Bar */}
        <Box sx={{ mt: 1.8 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B', fontSize: '0.66rem', textTransform: 'uppercase' }}>
            Pipeline Stage (Click to move)
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap', mt: 0.7 }}>
            {stages.map((st, idx) => {
              const isCurrent = st.id === deal.stageId;
              const isPast = currentStageIdx > -1 && idx < currentStageIdx;
              return (
                <Chip
                  key={st.id}
                  label={st.name}
                  size="small"
                  icon={isCurrent || isPast ? <CheckIcon sx={{ fontSize: '14px !important' }} /> : undefined}
                  onClick={() => {
                    if (!isCurrent) onMoveStage(deal, st.id);
                  }}
                  sx={{
                    height: 24,
                    fontSize: '0.7rem',
                    fontWeight: isCurrent ? 700 : 600,
                    cursor: isCurrent ? 'default' : 'pointer',
                    bgcolor: isCurrent
                      ? brandColors.electricViolet
                      : isPast
                      ? brandColors.tintMist
                      : '#F1F5F9',
                    color: isCurrent ? '#FFFFFF' : isPast ? brandColors.royalIndigo : '#475569',
                    border: isCurrent ? `1px solid ${brandColors.electricViolet}` : '1px solid #E2E8F0',
                    '&:hover': !isCurrent
                      ? { bgcolor: brandColors.tintMist, borderColor: brandColors.electricViolet }
                      : undefined,
                  }}
                />
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* Tabs */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{
          px: 2,
          borderBottom: '1px solid #E2E8F0',
          minHeight: 40,
          '& .MuiTab-root': { minHeight: 40, fontSize: '0.8rem', fontWeight: 700, textTransform: 'none' },
        }}
      >
        <Tab label="Deal Details" value="overview" />
        <Tab label={`Activities (${activities.length})`} value="activities" />
      </Tabs>

      {/* Tab Body */}
      <Box sx={{ p: 2.2, overflowY: 'auto', flexGrow: 1 }}>
        {tab === 'overview' ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <Typography variant="caption" fontWeight={700} color="#64748B" textTransform="uppercase" sx={{ fontSize: '0.66rem' }}>
                Associated Records
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CompanyIcon sx={{ fontSize: 18, color: '#EC4899' }} />
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    {deal.companyName || 'No company linked'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ContactIcon sx={{ fontSize: 18, color: brandColors.electricViolet }} />
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    {deal.contactName || 'No primary contact'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CalendarIcon sx={{ fontSize: 18, color: '#D97706' }} />
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    Expected Close: {deal.expectedClose ? deal.expectedClose.split('T')[0] : 'Not set'}
                  </Typography>
                </Box>
              </Box>
            </Box>

            {deal.lostReason && (
              <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#FEF2F2', border: '1px solid #FECACA' }}>
                <Typography variant="caption" fontWeight={700} color="#DC2626">
                  LOST REASON
                </Typography>
                <Typography variant="body2" color="#991B1B" sx={{ mt: 0.3 }}>
                  {deal.lostReason}
                </Typography>
              </Box>
            )}

            <Divider />

            <Box>
              <Typography variant="caption" fontWeight={700} color="#64748B" textTransform="uppercase" sx={{ fontSize: '0.66rem' }}>
                Record Metadata
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6, fontSize: '0.78rem' }}>
                Created: {deal.createdAt ? new Date(deal.createdAt).toLocaleDateString() : 'Recently'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3, fontSize: '0.78rem' }}>
                Stage Probability: {currentStage?.probability ?? 0}%
              </Typography>
            </Box>
          </Box>
        ) : (
          <Box>
            <Box component="form" onSubmit={handleAddNote} sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                size="small"
                fullWidth
                placeholder="Add a follow-up task for this deal..."
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value)}
              />
              <Button type="submit" variant="contained" size="small" disabled={savingNote || !noteSubject.trim()} startIcon={<AddIcon />}>
                Add
              </Button>
            </Box>

            {loadingActs ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={22} />
              </Box>
            ) : activities.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4, bgcolor: '#F8FAFC', borderRadius: 2, border: '1px dashed #CBD5E1' }}>
                <ActivityIcon sx={{ fontSize: 28, color: '#94A3B8', mb: 0.5 }} />
                <Typography variant="body2" color="text.secondary">
                  No activities logged for this deal yet.
                </Typography>
              </Box>
            ) : (
              <List disablePadding>
                {activities.map((act) => (
                  <ListItem
                    key={act.id}
                    sx={{
                      mb: 1,
                      p: 1.2,
                      borderRadius: 2,
                      border: '1px solid #E2E8F0',
                      bgcolor: act.completed ? '#F8FAFC' : '#FFFFFF',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ textDecoration: act.completed ? 'line-through' : 'none', color: brandColors.midnight }}
                      >
                        {act.subject}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(act.type || 'task').toUpperCase()} • {act.dueDate ? act.dueDate.split('T')[0] : 'No due date'}
                      </Typography>
                    </Box>
                    <Chip
                      label={act.completed ? 'Done' : act.priority || 'Open'}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        bgcolor: act.completed ? '#DCFCE7' : brandColors.tintMist,
                        color: act.completed ? '#16A34A' : brandColors.royalIndigo,
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        )}
      </Box>
    </Drawer>
  );
};
