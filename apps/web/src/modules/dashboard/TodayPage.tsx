import React, { useState, useEffect, useMemo } from 'react';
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
  Chip,
  Divider,
  IconButton,
  Tooltip,
  Tabs,
  Tab,
  InputBase,
  LinearProgress,
  Checkbox,
} from '@mui/material';
import {
  ViewKanbanOutlined as DealIcon,
  TrendingUp as TrendingUpIcon,
  AssignmentTurnedIn as CompletedTaskIcon,
  Schedule as PendingIcon,
  ArrowForward as ArrowRightIcon,
  DeleteOutline as DeleteIcon,
  Add as AddIcon,
  EmojiEventsOutlined as WinRateIcon,
  PhoneInTalkOutlined as CallIcon,
  EventOutlined as MeetingIcon,
  TaskAltOutlined as TaskIcon,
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
  const [allDeals, setAllDeals] = useState<any[]>([]);
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [dealMetrics, setDealMetrics] = useState<any>(null);
  const [activityTab, setActivityTab] = useState<'all' | 'task' | 'call' | 'meeting'>('all');
  const [quickTaskSubject, setQuickTaskSubject] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const loadOverview = async () => {
    try {
      const [taskRes, dealRes, pipeRes] = await Promise.all([
        api.get('/activities?filter=today'),
        api.get('/deals'),
        api.get('/deals/pipelines'),
      ]);
      setTasks(taskRes.data.activities || []);
      setAllDeals(dealRes.data.deals || []);
      setDealMetrics(dealRes.data.metrics || null);
      setPipelines(pipeRes.data.pipelines || []);
    } catch (err) {
      console.error('Failed to load overview data:', err);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  // Build stageId -> { name, color } lookup map across all pipelines
  const stageMap = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    pipelines.forEach((p) => {
      (p.stages || []).forEach((s: any) => {
        map[s.id] = { name: s.name, color: s.color || brandColors.electricViolet };
      });
    });
    return map;
  }, [pipelines]);

  const defaultPipeline = useMemo(
    () => pipelines.find((p) => p.isDefault) || pipelines[0] || null,
    [pipelines]
  );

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

  const handleQuickAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = quickTaskSubject.trim();
    if (!subject || addingTask) return;
    setAddingTask(true);
    try {
      const todayIso = new Date().toISOString().split('T')[0];
      const res = await api.post('/activities', {
        type: activityTab === 'all' ? 'task' : activityTab,
        subject,
        priority: 'medium',
        dueDate: todayIso,
      });
      if (res.data?.activity) {
        setTasks((prev) => [res.data.activity, ...prev]);
      } else {
        await loadOverview();
      }
      setQuickTaskSubject('');
    } catch (err) {
      console.error('Failed to quick-add task:', err);
    } finally {
      setAddingTask(false);
    }
  };

  const formatCurrency = (val: number) => formatCurrencyValue(val, workspace?.currency);

  const filteredTasks = useMemo(() => {
    if (activityTab === 'all') return tasks;
    return tasks.filter((t) => (t.type || 'task') === activityTab);
  }, [tasks, activityTab]);

  const { wonStageIds, lostStageIds } = useMemo(() => {
    const won = new Set<string>(['won']);
    const lost = new Set<string>(['lost']);
    pipelines.forEach((p) => {
      (p.stages || []).forEach((s: any) => {
        if (s.type === 'won' || s.id === 'won') won.add(s.id);
        if (s.type === 'lost' || s.id === 'lost') lost.add(s.id);
      });
    });
    return { wonStageIds: won, lostStageIds: lost };
  }, [pipelines]);

  const activeOpenDeals = useMemo(
    () => allDeals.filter((d) => !wonStageIds.has(d.stageId) && !lostStageIds.has(d.stageId)),
    [allDeals, wonStageIds, lostStageIds]
  );

  const wonDeals = useMemo(
    () => allDeals.filter((d) => wonStageIds.has(d.stageId)),
    [allDeals, wonStageIds]
  );

  const topDeals = useMemo(() => activeOpenDeals.slice(0, 5), [activeOpenDeals]);

  const computedOpenValue = dealMetrics?.totalPipelineValue ?? activeOpenDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const computedOpenCount = dealMetrics?.openDealsCount ?? activeOpenDeals.length;
  const computedWonValue = dealMetrics?.wonValue || wonDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const computedWonCount = dealMetrics?.wonDealsCount || wonDeals.length;
  const totalDealsCount = allDeals.length || computedOpenCount + computedWonCount;
  const winRate = totalDealsCount > 0 ? Math.round((computedWonCount / totalDealsCount) * 100) : 0;

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const getTypeIcon = (type: string) => {
    if (type === 'call') return <CallIcon sx={{ fontSize: 15, color: '#0EA5E9' }} />;
    if (type === 'meeting') return <MeetingIcon sx={{ fontSize: 15, color: '#EC4899' }} />;
    return <TaskIcon sx={{ fontSize: 15, color: brandColors.electricViolet }} />;
  };

  return (
    <Box sx={{ maxWidth: 1320, mx: 'auto' }}>
      {/* Bigin Home Header */}
      <Box
        sx={{
          mb: 2,
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1.5,
        }}
      >
        <Box>
          <Typography
            variant="h6"
            fontWeight={800}
            color={brandColors.midnight}
            sx={{ fontSize: '1.3rem', lineHeight: 1.2 }}
          >
            Hello, {user?.name?.split(' ')[0] || 'Admin'}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, fontSize: '0.78rem' }}>
            {todayFormatted} • Here is your daily sales & pipeline overview
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddIcon sx={{ fontSize: 15 }} />}
            onClick={() => navigate('/deals?quickAdd=1')}
            sx={{ py: 0.45, px: 1.4, fontSize: '0.76rem', borderColor: brandColors.pastelLilac, bgcolor: '#FFFFFF' }}
          >
            New Deal
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => navigate('/deals')}
            sx={{ py: 0.45, px: 1.4, fontSize: '0.76rem', borderColor: brandColors.pastelLilac, bgcolor: '#FFFFFF' }}
          >
            View Pipeline
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => navigate('/activities')}
            sx={{ py: 0.45, px: 1.5, fontSize: '0.76rem' }}
          >
            View Activities
          </Button>
        </Box>
      </Box>

      {/* 4 Interactive KPI Metric Cards */}
      <Grid container spacing={1.8} sx={{ mb: 2 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card
            onClick={() => navigate('/activities')}
            sx={{
              border: '1px solid #E2E8F0',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': { borderColor: brandColors.electricViolet, transform: 'translateY(-2px)' },
            }}
          >
            <CardContent sx={{ p: '14px 16px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.67rem', letterSpacing: '0.04em' }}
                  textTransform="uppercase"
                >
                  Activities Due Today
                </Typography>
                <Typography variant="h5" fontWeight={800} sx={{ mt: 0.25, color: brandColors.midnight, fontSize: '1.45rem' }}>
                  {tasks.length}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: tasks.length === 0 ? '#16A34A' : '#D97706', display: 'flex', alignItems: 'center', gap: 0.4, fontWeight: 600 }}
                >
                  <CompletedTaskIcon sx={{ fontSize: 13 }} /> {tasks.length === 0 ? 'All caught up' : `${tasks.length} pending`}
                </Typography>
              </Box>
              <Box sx={{ bgcolor: brandColors.tintMist, p: 1.1, borderRadius: 2 }}>
                <PendingIcon sx={{ color: brandColors.electricViolet, fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card
            onClick={() => navigate('/deals')}
            sx={{
              border: '1px solid #E2E8F0',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': { borderColor: brandColors.electricViolet, transform: 'translateY(-2px)' },
            }}
          >
            <CardContent sx={{ p: '14px 16px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.67rem', letterSpacing: '0.04em' }}
                  textTransform="uppercase"
                >
                  Active Pipeline Value
                </Typography>
                <Typography variant="h5" fontWeight={800} sx={{ mt: 0.25, color: brandColors.midnight, fontSize: '1.45rem' }}>
                  {formatCurrency(computedOpenValue)}
                </Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  {computedOpenCount} active opportunities
                </Typography>
              </Box>
              <Box sx={{ bgcolor: brandColors.tintMist, p: 1.1, borderRadius: 2 }}>
                <TrendingUpIcon sx={{ color: brandColors.electricViolet, fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card
            onClick={() => navigate('/deals')}
            sx={{
              border: '1px solid #E2E8F0',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': { borderColor: '#16A34A', transform: 'translateY(-2px)' },
            }}
          >
            <CardContent sx={{ p: '14px 16px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.67rem', letterSpacing: '0.04em' }}
                  textTransform="uppercase"
                >
                  Deals Won This Month
                </Typography>
                <Typography variant="h5" fontWeight={800} sx={{ mt: 0.25, color: '#16A34A', fontSize: '1.45rem' }}>
                  {formatCurrency(computedWonValue)}
                </Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  {computedWonCount} won deals
                </Typography>
              </Box>
              <Box sx={{ bgcolor: '#DCFCE7', p: 1.1, borderRadius: 2 }}>
                <DealIcon sx={{ color: '#16A34A', fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card
            onClick={() => navigate('/reports')}
            sx={{
              border: '1px solid #E2E8F0',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': { borderColor: '#EC4899', transform: 'translateY(-2px)' },
            }}
          >
            <CardContent sx={{ p: '14px 16px !important', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: brandColors.royalIndigo, fontWeight: 700, fontSize: '0.67rem', letterSpacing: '0.04em' }}
                  textTransform="uppercase"
                >
                  Deal Win Rate
                </Typography>
                <Typography variant="h5" fontWeight={800} sx={{ mt: 0.25, color: brandColors.midnight, fontSize: '1.45rem' }}>
                  {winRate}%
                </Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  {totalDealsCount} total tracked deals
                </Typography>
              </Box>
              <Box sx={{ bgcolor: '#FCE7F3', p: 1.1, borderRadius: 2 }}>
                <WinRateIcon sx={{ color: '#EC4899', fontSize: 22 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Operational Cockpit */}
      <Grid container spacing={2}>
        {/* Left: Today's Priority Activities with Inline Quick-Add */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #E2E8F0', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardHeader
              title="Today's Priority Activities"
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight, fontSize: '0.9rem' }}
              action={
                <Button
                  size="small"
                  endIcon={<ArrowRightIcon fontSize="small" />}
                  onClick={() => navigate('/activities')}
                  sx={{ fontSize: '0.74rem', color: brandColors.electricViolet }}
                >
                  View All
                </Button>
              }
              sx={{ py: 1.1, px: 2, borderBottom: '1px solid #E2E8F0' }}
            />

            {/* Segmented Type Filter Tabs */}
            <Box sx={{ px: 2, borderBottom: '1px solid #F1F5F9', bgcolor: '#F8FAFC' }}>
              <Tabs
                value={activityTab}
                onChange={(_, v) => setActivityTab(v)}
                sx={{
                  minHeight: 36,
                  '& .MuiTab-root': { minHeight: 36, py: 0.5, fontSize: '0.74rem', fontWeight: 600, textTransform: 'none' },
                }}
              >
                <Tab label={`All (${tasks.length})`} value="all" />
                <Tab label="Tasks" value="task" />
                <Tab label="Calls" value="call" />
                <Tab label="Meetings" value="meeting" />
              </Tabs>
            </Box>

            {/* Inline Quick-Add Task Bar */}
            <Box
              component="form"
              onSubmit={handleQuickAddTask}
              sx={{
                px: 2,
                py: 1,
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                bgcolor: '#FFFFFF',
              }}
            >
              <AddIcon sx={{ fontSize: 18, color: brandColors.electricViolet }} />
              <InputBase
                value={quickTaskSubject}
                onChange={(e) => setQuickTaskSubject(e.target.value)}
                placeholder={`Quick add a ${activityTab === 'all' ? 'task' : activityTab} for today... (Press Enter)`}
                fullWidth
                sx={{ fontSize: '0.8rem', color: brandColors.midnight }}
              />
              {quickTaskSubject.trim() && (
                <Button type="submit" size="small" variant="contained" disabled={addingTask} sx={{ py: 0.25, px: 1.2, fontSize: '0.72rem' }}>
                  Add
                </Button>
              )}
            </Box>

            <CardContent sx={{ p: 0, flexGrow: 1 }}>
              {filteredTasks.length === 0 ? (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                    No pending {activityTab === 'all' ? 'activities' : `${activityTab}s`} due today. All caught up!
                  </Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {filteredTasks.map((t, idx) => (
                    <React.Fragment key={t.id}>
                      <ListItem
                        sx={{
                          py: 0.9,
                          px: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          '&:hover': { bgcolor: '#F8FAFC' },
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0 }}>
                          <Tooltip title="Mark complete">
                            <Checkbox
                              size="small"
                              onChange={() => handleCompleteActivity(t.id)}
                              sx={{ p: 0.4, color: brandColors.electricViolet }}
                            />
                          </Tooltip>
                          {getTypeIcon(t.type || 'task')}
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              fontWeight={600}
                              color={brandColors.midnight}
                              noWrap
                              sx={{ fontSize: '0.82rem' }}
                            >
                              {t.subject}
                            </Typography>
                            {(t.companyName || t.contactName) && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                {[t.companyName, t.contactName].filter(Boolean).join(' • ')}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexShrink: 0 }}>
                          <Chip
                            label={t.priority?.toUpperCase() || 'NORMAL'}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '0.6rem',
                              fontWeight: 700,
                              bgcolor: t.priority === 'high' ? '#FEE2E2' : brandColors.tintMist,
                              color: t.priority === 'high' ? '#DC2626' : brandColors.royalIndigo,
                            }}
                          />
                          <Tooltip title="Remove">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteActivity(t.id)}
                              sx={{ p: 0.35, color: '#94A3B8', '&:hover': { color: '#DC2626', bgcolor: '#FEE2E2' } }}
                            >
                              <DeleteIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </ListItem>
                      {idx < filteredTasks.length - 1 && <Divider sx={{ borderColor: '#F1F5F9' }} />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right: Active Pipeline Deals & Stage Distribution */}
        <Grid item xs={12} md={6}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}>
            {/* Active Pipeline Deals */}
            <Card sx={{ border: '1px solid #E2E8F0' }}>
              <CardHeader
                title="Active Pipeline Deals"
                titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight, fontSize: '0.9rem' }}
                action={
                  <Button
                    size="small"
                    endIcon={<ArrowRightIcon fontSize="small" />}
                    onClick={() => navigate('/deals')}
                    sx={{ fontSize: '0.74rem', color: brandColors.electricViolet }}
                  >
                    Pipeline Board
                  </Button>
                }
                sx={{ py: 1.1, px: 2, borderBottom: '1px solid #E2E8F0' }}
              />
              <CardContent sx={{ p: 0 }}>
                {topDeals.length === 0 ? (
                  <Box sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary">
                      No active deals found. Create one in Pipelines!
                    </Typography>
                  </Box>
                ) : (
                  <List disablePadding>
                    {topDeals.map((d, idx) => {
                      const stageInfo = stageMap[d.stageId] || {
                        name: d.stageName || d.stageId?.replace(/_/g, ' ') || 'Open',
                        color: brandColors.electricViolet,
                      };
                      return (
                        <React.Fragment key={d.id}>
                          <ListItem
                            onClick={() => navigate('/deals')}
                            sx={{
                              py: 1.05,
                              px: 2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              cursor: 'pointer',
                              '&:hover': { bgcolor: '#F8FAFC' },
                            }}
                          >
                            <Box sx={{ minWidth: 0, pr: 1 }}>
                              <Typography variant="body2" fontWeight={700} color={brandColors.midnight} noWrap sx={{ fontSize: '0.84rem' }}>
                                {d.name}
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 0.25, flexWrap: 'wrap' }}>
                                {d.companyName && (
                                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem' }}>
                                    {d.companyName}
                                  </Typography>
                                )}
                                <Chip
                                  label={stageInfo.name}
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: '0.64rem',
                                    fontWeight: 700,
                                    bgcolor: brandColors.tintMist,
                                    color: brandColors.royalIndigo,
                                    borderLeft: `3px solid ${stageInfo.color}`,
                                  }}
                                />
                              </Box>
                            </Box>
                            <Typography variant="body2" fontWeight={800} color={brandColors.electricViolet} sx={{ fontSize: '0.88rem', flexShrink: 0 }}>
                              {formatCurrency(d.amount)}
                            </Typography>
                          </ListItem>
                          {idx < topDeals.length - 1 && <Divider sx={{ borderColor: '#F1F5F9' }} />}
                        </React.Fragment>
                      );
                    })}
                  </List>
                )}
              </CardContent>
            </Card>

            {/* Pipeline Stage Distribution */}
            {defaultPipeline && (
              <Card sx={{ border: '1px solid #E2E8F0', flexGrow: 1 }}>
                <CardHeader
                  title={`${defaultPipeline.name} • Stage Breakdown`}
                  titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight, fontSize: '0.88rem' }}
                  sx={{ py: 1, px: 2, borderBottom: '1px solid #E2E8F0' }}
                />
                <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                  {(defaultPipeline.stages || []).slice(0, 5).map((st: any) => {
                    const stageDeals = allDeals.filter((d) => d.stageId === st.id);
                    const stageTotal = stageDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
                    const pct = allDeals.length > 0 ? Math.round((stageDeals.length / allDeals.length) * 100) : 0;

                    return (
                      <Box key={st.id}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.4 }}>
                          <Typography variant="caption" fontWeight={600} color={brandColors.midnight} sx={{ fontSize: '0.74rem' }}>
                            {st.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ fontSize: '0.72rem' }}>
                            {stageDeals.length} {stageDeals.length === 1 ? 'deal' : 'deals'} • {formatCurrency(stageTotal)}
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 6,
                            borderRadius: 3,
                            bgcolor: '#F1F5F9',
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 3,
                              bgcolor: st.color || brandColors.electricViolet,
                            },
                          }}
                        />
                      </Box>
                    );
                  })}
                </CardContent>
              </Card>
            )}
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
