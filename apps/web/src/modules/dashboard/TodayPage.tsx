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
  LinearProgress,
  Divider,
  IconButton,
  Collapse,
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  RadioButtonUnchecked as UncheckedIcon,
  PeopleAltOutlined as ContactIcon,
  ViewKanbanOutlined as DealIcon,
  GroupAddOutlined as InviteIcon,
  MailOutline as EmailIcon,
  TrendingUp as TrendingUpIcon,
  AssignmentTurnedIn as CompletedTaskIcon,
  Schedule as PendingIcon,
  KeyboardArrowDown as ArrowDownIcon,
  KeyboardArrowUp as ArrowUpIcon,
  ArrowForward as ArrowRightIcon,
  AccessTime as TimeIcon,
} from '@mui/icons-material';
import { useAuth } from '../../core/auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { formatCurrency as formatCurrencyValue } from '../../core/utils/currency';
import { brandColors } from '../../core/theme/theme';
import api from '../../core/api/client';

export const TodayPage: React.FC = () => {
  const { user, workspace } = useAuth();
  const navigate = useNavigate();

  const [checklistOpen, setChecklistOpen] = useState(false);
  const [tasks, setTasks] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [dealMetrics, setDealMetrics] = useState<any>(null);

  const onboardingSteps = [
    {
      key: 'firstContactAdded',
      title: 'Add your first contact',
      description: 'Create a lead or customer record with name and email.',
      done: workspace?.onboarding?.firstContactAdded ?? true,
      action: () => navigate('/contacts'),
      actionText: 'Add Contact',
      icon: <ContactIcon sx={{ color: brandColors.electricViolet, fontSize: 18 }} />,
    },
    {
      key: 'firstDealCreated',
      title: 'Create your first deal',
      description: 'Set a deal value and drag it through the sales stages.',
      done: workspace?.onboarding?.firstDealCreated ?? true,
      action: () => navigate('/deals'),
      actionText: 'Create Deal',
      icon: <DealIcon sx={{ color: brandColors.electricViolet, fontSize: 18 }} />,
    },
    {
      key: 'teammateInvited',
      title: 'Invite a teammate',
      description: 'Collaborate with sales reps and managers on shared deals.',
      done: workspace?.onboarding?.teammateInvited ?? true,
      action: () => navigate('/settings'),
      actionText: 'Invite Teammate',
      icon: <InviteIcon sx={{ color: brandColors.electricViolet, fontSize: 18 }} />,
    },
    {
      key: 'emailConnected',
      title: 'Connect your email',
      description: 'Sync customer emails directly into the unified timeline.',
      done: workspace?.onboarding?.emailConnected ?? true,
      action: () => navigate('/settings'),
      actionText: 'Connect Email',
      icon: <EmailIcon sx={{ color: brandColors.electricViolet, fontSize: 18 }} />,
    },
  ];

  const completedCount = onboardingSteps.filter((s) => s.done).length;
  const allCompleted = completedCount === onboardingSteps.length;
  const progressPercent = (completedCount / onboardingSteps.length) * 100;

  useEffect(() => {
    // If not all completed, keep open; if completed, collapse by default to save space
    setChecklistOpen(!allCompleted);

    // Fetch live summary data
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
  }, [allCompleted]);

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

      {/* COMPACT & COLLAPSIBLE ONBOARDING BANNER */}
      <Card sx={{ mb: 2, border: '1px solid #ECE4F7' }}>
        <Box
          onClick={() => setChecklistOpen(!checklistOpen)}
          sx={{
            px: 2,
            py: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            bgcolor: allCompleted ? '#F0FDF4' : '#FAF8FD',
            borderBottom: checklistOpen ? '1px solid #ECE4F7' : 'none',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <CheckIcon sx={{ color: allCompleted ? '#16A34A' : brandColors.electricViolet, fontSize: 18 }} />
            <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.85rem' }}>
              {allCompleted ? 'Workspace Setup Completed' : 'Getting Started Checklist'} ({completedCount}/{onboardingSteps.length})
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              label={allCompleted ? 'COMPLETED' : `${Math.round(progressPercent)}%`}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.65rem',
                fontWeight: 700,
                bgcolor: allCompleted ? '#DCFCE7' : brandColors.tintMist,
                color: allCompleted ? '#166534' : brandColors.electricViolet,
                border: `1px solid ${allCompleted ? '#BBF7D0' : brandColors.pastelLilac}`,
              }}
            />
            <IconButton size="small" sx={{ p: 0.3 }}>
              {checklistOpen ? <ArrowUpIcon fontSize="small" /> : <ArrowDownIcon fontSize="small" />}
            </IconButton>
          </Box>
        </Box>

        <Collapse in={checklistOpen}>
          <List disablePadding>
            {onboardingSteps.map((step, idx) => (
              <React.Fragment key={step.key}>
                <ListItem
                  sx={{
                    px: 2.5,
                    py: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    bgcolor: step.done ? '#FAFAFA' : '#FFFFFF',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    {step.done ? (
                      <CheckIcon sx={{ color: '#16A34A', fontSize: 18 }} />
                    ) : (
                      <UncheckedIcon sx={{ color: brandColors.lavender, fontSize: 18 }} />
                    )}
                    <Box>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{
                          fontSize: '0.82rem',
                          textDecoration: step.done ? 'line-through' : 'none',
                          color: step.done ? 'text.secondary' : brandColors.midnight,
                        }}
                      >
                        {step.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem' }}>
                        {step.description}
                      </Typography>
                    </Box>
                  </Box>

                  {!step.done && (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={step.action}
                      sx={{
                        py: 0.2,
                        px: 1.2,
                        fontSize: '0.72rem',
                        borderColor: brandColors.pastelLilac,
                        color: brandColors.electricViolet,
                      }}
                    >
                      {step.actionText}
                    </Button>
                  )}
                </ListItem>
                {idx < onboardingSteps.length - 1 && <Divider sx={{ borderColor: '#ECE4F7' }} />}
              </React.Fragment>
            ))}
          </List>
        </Collapse>
      </Card>

      {/* COMPACT DAILY OPERATIONAL COCKPIT (TASKS & DEALS) */}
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
                    No pending tasks due today. All caught up!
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
                  Kanban Board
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
