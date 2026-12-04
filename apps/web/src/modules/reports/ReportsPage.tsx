import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Divider,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  MenuItem,
  TextField,
  List,
  ListItem,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  CheckCircle as WonIcon,
  People as LeadsIcon,
  FilterAlt as FunnelIcon,
  EmojiEvents as LeaderboardIcon,
  AssignmentTurnedIn as TaskDoneIcon,
} from '@mui/icons-material';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrency as formatCurrencyValue } from '../../core/utils/currency';

export const ReportsPage: React.FC = () => {
  const { workspace } = useAuth();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('this_month');

  useEffect(() => {
    fetchReports();
  }, [timeRange]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/dashboard');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => formatCurrencyValue(val, workspace?.currency);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress sx={{ color: brandColors.electricViolet }} />
      </Box>
    );
  }

  const pipeline = data?.pipeline || {};
  const stageFunnel = data?.stageFunnel || [];
  const leadsTrend = data?.leadsTrend || [];
  const repLeaderboard = data?.repLeaderboard || [];
  const topClosingDeals = data?.topClosingDeals || [];

  const targetProgress = Math.min(100, Math.round(((pipeline.wonRevenue || 0) / (pipeline.targetRevenue || 1000000)) * 100));

  return (
    <Box sx={{ maxWidth: 1300, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3.5 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} color={brandColors.midnight}>
            Dashboard & Reports
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Real-time pipeline analytics, revenue forecast, and sales performance metrics
          </Typography>
        </Box>

        <TextField
          select
          size="small"
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          sx={{ minWidth: 150, bgcolor: '#FFFFFF', borderRadius: 2 }}
        >
          <MenuItem value="this_month">This Month</MenuItem>
          <MenuItem value="this_quarter">This Quarter</MenuItem>
          <MenuItem value="ytd">Year to Date (YTD)</MenuItem>
        </TextField>
      </Box>

      {/* 6 CORE EXECUTIVE DASHBOARD WIDGETS (2 to 3 per row) */}
      <Grid container spacing={3}>
        {/* WIDGET 1: Open Pipeline Value & Weighted Forecast */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              avatar={<TrendingUpIcon sx={{ color: brandColors.electricViolet }} />}
              title="Open Pipeline & Weighted Forecast"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="Current sales opportunities probability weighted"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 3 }}>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: brandColors.royalIndigo, fontWeight: 700 }} textTransform="uppercase">
                    Total Pipeline Value
                  </Typography>
                  <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, color: brandColors.midnight }}>
                    {formatCurrency(pipeline.totalPipelineValue || 0)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Across {pipeline.openDealsCount || 0} active deals
                  </Typography>
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: brandColors.royalIndigo, fontWeight: 700 }} textTransform="uppercase">
                    Weighted Forecast
                  </Typography>
                  <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, color: brandColors.electricViolet }}>
                    {formatCurrency(pipeline.weightedForecast || 0)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Estimated closing realization
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* WIDGET 2: Deals Won This Month vs Target */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              avatar={<WonIcon sx={{ color: '#16A34A' }} />}
              title="Deals Won vs Target"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="Monthly sales quota tracking"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 1 }}>
                <Box>
                  <Typography variant="h4" fontWeight={700} sx={{ color: '#16A34A' }}>
                    {formatCurrency(pipeline.wonRevenue || 0)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Target: {formatCurrency(pipeline.targetRevenue || 1000000)}
                  </Typography>
                </Box>
                <Chip
                  label={`${targetProgress}% Achieved`}
                  size="small"
                  sx={{ bgcolor: '#DCFCE7', color: '#166534', fontWeight: 700 }}
                />
              </Box>
              <LinearProgress
                variant="determinate"
                value={targetProgress}
                sx={{
                  height: 10,
                  borderRadius: 5,
                  bgcolor: brandColors.tintMist,
                  '& .MuiLinearProgress-bar': { bgcolor: '#16A34A', borderRadius: 5 },
                  mt: 2,
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* WIDGET 3: Deals by Stage Funnel */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              avatar={<FunnelIcon sx={{ color: brandColors.electricViolet }} />}
              title="Pipeline Stage Funnel"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="Conversion distribution across stages"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 3 }}>
              {(() => {
                const totalFunnelValue = stageFunnel.reduce((sum: number, s: any) => sum + Number(s.value || 0), 0);
                return (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.8 }}>
                    {stageFunnel.map((st: any) => {
                      const stVal = Number(st.value || 0);
                      const pct = totalFunnelValue > 0 && stVal > 0 ? Math.min(100, Math.round((stVal / totalFunnelValue) * 100)) : 0;
                      return (
                        <Box key={st.stageId}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                              {st.stageName} ({st.count})
                            </Typography>
                            <Typography variant="caption" fontWeight={700} color={brandColors.electricViolet}>
                              {formatCurrency(st.value)}
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              bgcolor: brandColors.tintMist,
                              '& .MuiLinearProgress-bar': { bgcolor: brandColors.electricViolet, borderRadius: 3 },
                            }}
                          />
                        </Box>
                      );
                    })}
                  </Box>
                );
              })()}
            </CardContent>
          </Card>
        </Grid>

        {/* WIDGET 4: New Leads Over Time */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              avatar={<LeadsIcon sx={{ color: brandColors.lavender }} />}
              title="New Leads Ingested Over Time"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="Monthly acquisition velocity"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 3, overflow: 'hidden' }}>
              {(() => {
                const maxLeads = Math.max(1, ...leadsTrend.map((d: any) => Number(d.leads || 0)));
                const MAX_BAR_HEIGHT = 120;
                return (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-around',
                      height: 190,
                      pt: 2,
                      gap: 1.5,
                    }}
                  >
                    {leadsTrend.map((item: any) => {
                      const count = Number(item.leads || 0);
                      const barHeight =
                        count === 0
                          ? 6
                          : Math.max(12, Math.round((count / maxLeads) * MAX_BAR_HEIGHT));
                      return (
                        <Box
                          key={item.month}
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 0.8,
                            flex: 1,
                            maxWidth: 80,
                          }}
                        >
                          <Typography variant="caption" fontWeight={700} color={brandColors.electricViolet}>
                            {count}
                          </Typography>
                          <Box
                            sx={{
                              width: '100%',
                              maxWidth: 48,
                              height: barHeight,
                              bgcolor: count === 0 ? '#E5DCF5' : brandColors.electricViolet,
                              borderRadius: '6px 6px 0 0',
                              transition: 'height 0.3s ease',
                            }}
                          />
                          <Typography variant="caption" fontWeight={600} color="text.secondary">
                            {item.month}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                );
              })()}
            </CardContent>
          </Card>
        </Grid>

        {/* WIDGET 5: Rep Activity Leaderboard */}
        <Grid item xs={12} md={5}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              avatar={<LeaderboardIcon sx={{ color: '#D97706' }} />}
              title="Rep Activity Leaderboard"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="Calls, tasks and demos completed"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 2 }}>
              <List disablePadding>
                {repLeaderboard.map((rep: any) => (
                  <ListItem key={rep.name} sx={{ px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <TaskDoneIcon sx={{ color: '#16A34A', fontSize: 20 }} />
                      <Typography variant="subtitle2" fontWeight={600} color={brandColors.midnight}>
                        {rep.name}
                      </Typography>
                    </Box>
                    <Chip
                      label={`${rep.completed} Completed`}
                      size="small"
                      sx={{
                        bgcolor: brandColors.tintMist,
                        color: brandColors.electricViolet,
                        fontWeight: 700,
                        fontSize: '0.72rem',
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* WIDGET 6: Top Deals Closing Soon */}
        <Grid item xs={12} md={7}>
          <Card sx={{ border: '1px solid #ECE4F7', height: '100%' }}>
            <CardHeader
              title="Top Deals Closing Soon"
              titleTypographyProps={{ variant: 'subtitle1', fontWeight: 700, color: brandColors.midnight }}
              subheader="High-value opportunities requiring immediate attention"
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: brandColors.canvasBg }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Deal Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Company</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Prob.</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {topClosingDeals.map((deal: any) => (
                    <TableRow key={deal.id} hover>
                      <TableCell sx={{ fontWeight: 600, color: brandColors.midnight }}>
                        {deal.name}
                      </TableCell>
                      <TableCell>{deal.companyName}</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: brandColors.electricViolet }}>
                        {formatCurrency(deal.amount)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={`${deal.probability}%`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: brandColors.tintMist,
                            color: brandColors.electricViolet,
                            fontSize: '0.7rem',
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
