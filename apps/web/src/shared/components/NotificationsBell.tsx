import React, { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  List,
  ListItem,
  Popover,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  NotificationsNoneOutlined as NotificationsIcon,
  CheckCircleOutline as CompleteIcon,
  Event as MeetingIcon,
  PhoneInTalk as CallIcon,
  Handshake as DealIcon,
  Schedule as TaskIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrency } from '../../core/utils/currency';

interface NotificationItem {
  id: string;
  kind: 'overdue_activity' | 'today_activity' | 'upcoming_activity' | 'deal_closing';
  activityId?: string;
  activityType?: string;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeColor: { bg: string; text: string };
  route: string;
}

export const NotificationsBell: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const [todayRes, overdueRes, upcomingRes, dealsRes, pipelinesRes] = await Promise.all([
        api.get('/activities?filter=today'),
        api.get('/activities?filter=overdue'),
        api.get('/activities?filter=upcoming'),
        api.get('/deals'),
        api.get('/deals/pipelines'),
      ]);

      const nextItems: NotificationItem[] = [];
      const seenActivityIds = new Set<string>();
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

      // 1. Overdue reminders/activities
      for (const a of overdueRes.data?.activities || []) {
        seenActivityIds.add(a.id);
        nextItems.push({
          id: `overdue-${a.id}`,
          kind: 'overdue_activity',
          activityId: a.id,
          activityType: a.type,
          title: a.subject,
          subtitle: a.dueAt
            ? `Was due ${new Date(a.dueAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
            : 'Overdue reminder',
          badgeText: 'OVERDUE',
          badgeColor: { bg: '#FEE2E2', text: '#B91C1C' },
          route: '/activities',
        });
      }

      // 2. Activities due today
      for (const a of todayRes.data?.activities || []) {
        seenActivityIds.add(a.id);
        const p = a.priority || 'medium';
        const badgeColor =
          p === 'high'
            ? { bg: '#FEE2E2', text: '#B91C1C' }
            : p === 'medium'
            ? { bg: '#FFEDD5', text: '#C2410C' }
            : { bg: '#FEF9C3', text: '#A16207' };

        nextItems.push({
          id: `today-${a.id}`,
          kind: 'today_activity',
          activityId: a.id,
          activityType: a.type,
          title: a.subject,
          subtitle: a.dueAt
            ? `Today at ${new Date(a.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'Due today',
          badgeText: p.toUpperCase(),
          badgeColor,
          route: '/activities',
        });
      }

      // 3. Upcoming activities due within the next 7 days
      for (const a of upcomingRes.data?.activities || []) {
        if (seenActivityIds.has(a.id) || a.completed) continue;
        const rawDue = a.dueAt || a.dueDate;
        if (!rawDue) continue;
        const dueDateObj = new Date(rawDue);
        if (Number.isNaN(dueDateObj.getTime())) continue;
        const dueDayMs = new Date(dueDateObj.getFullYear(), dueDateObj.getMonth(), dueDateObj.getDate()).getTime();
        const diffDays = Math.round((dueDayMs - startOfToday) / (24 * 60 * 60 * 1000));
        if (diffDays <= 0 || dueDayMs > startOfToday + sevenDaysMs) continue;

        seenActivityIds.add(a.id);
        nextItems.push({
          id: `upcoming-${a.id}`,
          kind: 'upcoming_activity',
          activityId: a.id,
          activityType: a.type,
          title: a.subject,
          subtitle: dueDateObj.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          badgeText: diffDays === 1 ? 'TOMORROW' : `IN ${diffDays}D`,
          badgeColor: { bg: brandColors.tintMist, text: brandColors.royalIndigo },
          route: '/activities',
        });
      }

      // 4. Open deals closing within 7 days (or overdue close date)
      const closedStageIds = new Set<string>(['won', 'lost']);
      for (const pl of pipelinesRes.data?.pipelines || []) {
        for (const st of pl.stages || []) {
          if (st.type === 'won' || st.type === 'lost') {
            closedStageIds.add(st.id);
          }
        }
      }

      for (const d of dealsRes.data?.deals || []) {
        if (!d.expectedClose || closedStageIds.has(d.stageId)) continue;
        const closeDate = new Date(d.expectedClose);
        if (Number.isNaN(closeDate.getTime())) continue;
        const closeDayMs = new Date(closeDate.getFullYear(), closeDate.getMonth(), closeDate.getDate()).getTime();
        const diffDays = Math.round((closeDayMs - startOfToday) / (24 * 60 * 60 * 1000));

        if (closeDayMs <= startOfToday + sevenDaysMs) {
          const whenLabel =
            diffDays < 0
              ? 'Close Overdue'
              : diffDays === 0
              ? 'Closing Today'
              : `Closing in ${diffDays}d`;

          nextItems.push({
            id: `deal-${d.id}`,
            kind: 'deal_closing',
            title: `Deal: ${d.name}`,
            subtitle: `${formatCurrency(d.amount, workspace?.currency)}${d.companyName ? ` · ${d.companyName}` : ''}`,
            badgeText: whenLabel,
            badgeColor: diffDays <= 0 ? { bg: '#FEE2E2', text: '#B91C1C' } : { bg: '#F2E9FF', text: brandColors.electricViolet },
            route: '/deals',
          });
        }
      }

      setItems(nextItems);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    const onRefresh = () => loadNotifications();
    window.addEventListener('crm:data-imported', onRefresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('crm:data-imported', onRefresh);
    };
  }, []);

  const handleOpen = (e: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(e.currentTarget);
    loadNotifications();
  };

  const handleCompleteActivity = async (e: React.MouseEvent, activityId: string) => {
    e.stopPropagation();
    try {
      await api.patch(`/activities/${activityId}/status`, { completed: true });
      setItems((prev) => prev.filter((item) => item.activityId !== activityId));
    } catch (err) {
      console.error('Failed to complete activity:', err);
    }
  };

  const renderIcon = (item: NotificationItem) => {
    if (item.kind === 'deal_closing') return <DealIcon sx={{ fontSize: 18, color: brandColors.electricViolet }} />;
    if (item.activityType === 'call') return <CallIcon sx={{ fontSize: 18, color: '#2563EB' }} />;
    if (item.activityType === 'meeting') return <MeetingIcon sx={{ fontSize: 18, color: '#9333EA' }} />;
    return <TaskIcon sx={{ fontSize: 18, color: '#D97706' }} />;
  };

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton
          size="small"
          onClick={handleOpen}
          sx={{
            border: '1px solid #E8DFF5',
            bgcolor: '#FAF8FD',
            p: 0.5,
            color: brandColors.royalIndigo,
          }}
        >
          <Badge
            badgeContent={items.length}
            color="error"
            max={99}
            sx={{ '& .MuiBadge-badge': { fontSize: '0.62rem', height: 16, minWidth: 16 } }}
          >
            <NotificationsIcon sx={{ fontSize: 17 }} />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            width: 360,
            maxWidth: '92vw',
            mt: 1,
            borderRadius: 2.5,
            border: '1px solid #ECE4F7',
            boxShadow: '0 12px 32px rgba(11, 7, 32, 0.14)',
            overflow: 'hidden',
          },
        }}
      >
        <Box
          sx={{
            px: 2,
            py: 1.4,
            bgcolor: '#FAF8FD',
            borderBottom: '1px solid #ECE4F7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight}>
            Daily Reminders & Alerts
          </Typography>
          <Chip
            size="small"
            label={`${items.length} pending`}
            sx={{
              height: 20,
              fontSize: '0.68rem',
              fontWeight: 700,
              bgcolor: items.length > 0 ? brandColors.tintMist : '#F1F5F9',
              color: items.length > 0 ? brandColors.electricViolet : 'text.secondary',
            }}
          />
        </Box>

        {loading && items.length === 0 ? (
          <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress size={22} sx={{ color: brandColors.electricViolet }} />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ py: 4, px: 2, textAlign: 'center' }}>
            <CompleteIcon sx={{ fontSize: 34, color: '#16A34A', mb: 0.75 }} />
            <Typography variant="subtitle2" fontWeight={600} color={brandColors.midnight}>
              All caught up!
            </Typography>
            <Typography variant="caption" color="text.secondary">
              No pending reminders or deal closings due soon.
            </Typography>
          </Box>
        ) : (
          <List disablePadding sx={{ maxHeight: 340, overflowY: 'auto' }}>
            {items.map((item, idx) => (
              <React.Fragment key={item.id}>
                <ListItem
                  onClick={() => {
                    setAnchorEl(null);
                    navigate(item.route);
                  }}
                  sx={{
                    px: 2,
                    py: 1.25,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.25,
                    '&:hover': { bgcolor: '#FAF8FD' },
                  }}
                >
                  <Box sx={{ pt: 0.3 }}>{renderIcon(item)}</Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={700} color={brandColors.midnight} noWrap>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" noWrap>
                      {item.subtitle}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                    <Chip
                      size="small"
                      label={item.badgeText}
                      sx={{
                        height: 20,
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        bgcolor: item.badgeColor.bg,
                        color: item.badgeColor.text,
                      }}
                    />
                    {item.activityId && (
                      <Tooltip title="Mark completed">
                        <IconButton
                          size="small"
                          onClick={(e) => handleCompleteActivity(e, item.activityId!)}
                          sx={{ p: 0.25, color: '#16A34A', '&:hover': { bgcolor: '#DCFCE7' } }}
                        >
                          <CompleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </ListItem>
                {idx < items.length - 1 && <Divider sx={{ borderColor: '#F3EEFC' }} />}
              </React.Fragment>
            ))}
          </List>
        )}

        <Box sx={{ p: 1, borderTop: '1px solid #ECE4F7', bgcolor: '#FAF8FD', display: 'flex', justifyContent: 'space-between' }}>
          <Button
            size="small"
            onClick={() => {
              setAnchorEl(null);
              navigate('/activities');
            }}
            sx={{ textTransform: 'none', fontSize: '0.74rem', fontWeight: 700, color: brandColors.electricViolet }}
          >
            Open Activities
          </Button>
          <Button
            size="small"
            onClick={() => {
              setAnchorEl(null);
              navigate('/deals');
            }}
            sx={{ textTransform: 'none', fontSize: '0.74rem', fontWeight: 700, color: brandColors.electricViolet }}
          >
            Open Pipelines
          </Button>
        </Box>
      </Popover>
    </>
  );
};
