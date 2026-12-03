import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Button,
  List,
  ListItem,
  ListItemText,
  Chip,
  Divider,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  ViewKanbanOutlined as DealIcon,
  TrendingUp as TrendingUpIcon,
  AssignmentTurnedIn as CompletedTaskIcon,
  Schedule as PendingIcon,
  ArrowForward as ArrowRightIcon,
  AccessTime as TimeIcon,
  CheckCircleOutline as CompleteIcon,
  DeleteOutline as DeleteIcon,
} from '@mui/icons-material';
import { useAuth } from '../../core/auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { formatCurrency as formatCurrencyValue } from '../../core/utils/currency';
import { brandColors } from '../../core/theme/theme';
import api from '../../core/api/client';

export const TodayPage: React.FC = () => {
  const { user, workspace } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [dealMetrics, setDealMetrics] = useState<any>(null);

  useEffect(() => {
    const loadOverview = async () => {
      try {
        const [taskRes, dealRes] = await Promise.all([
          api.get('/activities?filter=today'),
          api.get('/deals'),
        ]);
        setTasks(taskRes.data.activities || []);
        setDeals(dealRes.data.deals?.slice(0, 4) || []);
        setDealMetrics(dealRes.data.metrics || null);
      } catch (err) {
        console.error('Failed to load overview data:', err);
      }
    };
    loadOverview();
  }, []);

  const handleCompleteActivity = async (id: string) => {
    try {
      await api.patch(`/activities/${id}/status`, { completed: true });
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Failed to complete activity:', err);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      await api.delete(`/activities/${id}`);
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Failed to delete activity:', err);
    }
  };

  const formatCurrency = (val: number) => formatCurrencyValue(val, workspace?.currency);

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      {/* Compact Header */}
      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h6" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '1.25rem', lineHeight: 1.2 }}>
            Hello {user?.name?.split(' ')[0] || 'Admin'}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => navigate('/deals')}
            sx={{ py: 0.4, px: 1.5, fontSize: '0.78rem', borderColor: brandColors.pastelLilac }}
          >
            View Pipeline
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => navigate('/activities')}
            sx={{ py: 0.4, px: 1.5, fontSize: '0.78rem', bgcolor: brandColors.electricViolet }}
          >
            View Activities
          </Button>
        </Box>
      </Box>

      {/* COMPACT KPI METRIC CARDS */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} sm={4}>
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardContent sx={{ p: '14px 18px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="caption" sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.68rem', letterSpacing: '0.04em' }} textTransform="uppercase">
                  Activities Due Today
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.2, color: brandColors.midnight, fontSize: '1.45rem' }}>
                  {tasks.length}
                </Typography>
                <Typography variant="caption" sx={{ color: tasks.length === 0 ? '#16A34A' : '#D97706', display: 'flex', alignItems: 'center', gap: 0.4, fontWeight: 600 }}>
                  <CompletedTaskIcon sx={{ fontSize: 13 }} /> {tasks.length === 0 ? 'All caught up' : `${tasks.length} pending`}
                </Typography>
              </Box>
              <Box sx={{ bgcolor: brandColors.tintMist, p: 1, borderRadius: 2 }}>
                <PendingIcon sx={{ color: brandColors.electricViolet, fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardContent sx={{ p: '14px 18px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="caption" sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.68rem', letterSpacing: '0.04em' }} textTransform="uppercase">
                  Active Pipeline Value
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.2, color: brandColors.midnight, fontSize: '1.45rem' }}>
                  {formatCurrency(dealMetrics?.totalPipelineValue || 0)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {dealMetrics?.openDealsCount || 0} active opportunities
                </Typography>
              </Box>
              <Box sx={{ bgcolor: brandColors.tintMist, p: 1, borderRadius: 2 }}>
                <TrendingUpIcon sx={{ color: brandColors.electricViolet, fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardContent sx={{ p: '14px 18px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="caption" sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.68rem', letterSpacing: '0.04em' }} textTransform="uppercase">
                  Deals Won This Month
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.2, color: '#16A34A', fontSize: '1.45rem' }}>
                  {formatCurrency(dealMetrics?.wonValue || 0)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {dealMetrics?.wonDealsCount || 0} won deals
                </Typography>
              </Box>
              <Box sx={{ bgcolor: '#FEF3C7', p: 1, borderRadius: 2 }}>
                <DealIcon sx={{ color: '#D97706', fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* COMPACT DAILY OPERATIONAL COCKPIT (ACTIVITIES & DEALS) */}
      <Grid container spacing={2}>
        {/* Left: Today's Priority Tasks */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              title="Today's Priority Activities"
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight, fontSize: '0.88rem' }}
              action={
                <Button size="small" endIcon={<ArrowRightIcon fontSize="small" />} onClick={() => navigate('/activities')} sx={{ fontSize: '0.75rem', color: brandColors.electricViolet }}>
                  View All
                </Button>
              }
              sx={{ py: 1.2, px: 2, borderBottom: '1px solid #ECE4F7' }}
            />
            <CardContent sx={{ p: 0 }}>
              {tasks.length === 0 ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">
                    No pending activities due today. All caught up!
                  </Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {tasks.map((t, idx) => (
                    <React.Fragment key={t.id}>
                      <ListItem sx={{ py: 1, px: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <TimeIcon sx={{ color: brandColors.lavender, fontSize: 16 }} />
                          <Box>
                            <Typography variant="body2" fontWeight={600} color={brandColors.midnight} sx={{ fontSize: '0.82rem' }}>
                              {t.subject}
                            </Typography>
                            {t.companyName && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                {t.companyName} {t.contactName ? `• ${t.contactName}` : ''}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <Chip
                            label={t.priority?.toUpperCase() || 'NORMAL'}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '0.62rem',
                              fontWeight: 700,
                              bgcolor: t.priority === 'high' ? '#FEE2E2' : '#FEF3C7',
                              color: t.priority === 'high' ? '#DC2626' : '#D97706',
                            }}
                          />
                          <Tooltip title="Mark as completed">
                            <IconButton
                              size="small"
                              onClick={() => handleCompleteActivity(t.id)}
                              sx={{ p: 0.35, color: '#16A34A', '&:hover': { bgcolor: '#DCFCE7' } }}
                            >
                              <CompleteIcon sx={{ fontSize: 17 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Remove reminder">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteActivity(t.id)}
                              sx={{ p: 0.35, color: '#DC2626', '&:hover': { bgcolor: '#FEE2E2' } }}
                            >
                              <DeleteIcon sx={{ fontSize: 17 }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </ListItem>
                      {idx < tasks.length - 1 && <Divider sx={{ borderColor: '#ECE4F7' }} />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right: Active Opportunities Preview */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              title="Active Pipeline Deals"
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight, fontSize: '0.88rem' }}
              action={
                <Button size="small" endIcon={<ArrowRightIcon fontSize="small" />} onClick={() => navigate('/deals')} sx={{ fontSize: '0.75rem', color: brandColors.electricViolet }}>
                  Pipeline Board
                </Button>
              }
              sx={{ py: 1.2, px: 2, borderBottom: '1px solid #ECE4F7' }}
            />
            <CardContent sx={{ p: 0 }}>
              {deals.length === 0 ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">
                    No open deals. Create a deal to populate the pipeline.
                  </Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {deals.map((d, idx) => (
                    <React.Fragment key={d.id}>
                      <ListItem sx={{ py: 1, px: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box>
                          <Typography variant="body2" fontWeight={600} color={brandColors.midnight} sx={{ fontSize: '0.82rem' }}>
                            {d.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                            {d.companyName || 'Independent'} • Stage: {d.stageId?.replace('_', ' ').toUpperCase()}
                          </Typography>
                        </Box>
                        <Typography variant="body2" fontWeight={700} color={brandColors.electricViolet} sx={{ fontSize: '0.85rem' }}>
                          {formatCurrency(d.amount)}
                        </Typography>
                      </ListItem>
                      {idx < deals.length - 1 && <Divider sx={{ borderColor: '#ECE4F7' }} />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
