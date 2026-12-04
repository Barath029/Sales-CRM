import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Tabs,
  Tab,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  Divider,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  CheckCircleOutline as TaskIcon,
  PhoneInTalk as CallIcon,
  Event as MeetingIcon,
  Description as NoteIcon,
  Email as EmailIcon,
  Schedule as ScheduleIcon,
  CalendarMonth as CalendarIcon,
  DeleteOutline as DeleteIcon,
} from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { ActivityCalendarView } from './ActivityCalendarView';

type PrimaryTab = 'calendar' | 'tasks' | 'events' | 'calls';
type StatusFilter = 'today' | 'overdue' | 'upcoming' | 'all';

export const ActivitiesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activities, setActivities] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>({ today: 0, overdue: 0, completed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('calendar');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Log activity / reminder modal
  const [logOpen, setLogOpen] = useState(false);
  const [type, setType] = useState('meeting');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [dealId, setDealId] = useState('');
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState<string | null>(null);

  useEffect(() => {
    fetchActivities();
  }, [primaryTab, statusFilter]);

  useEffect(() => {
    if (searchParams.get('quickAdd') === '1') {
      setLogOpen(true);
      searchParams.delete('quickAdd');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    api
      .get('/deals')
      .then((res) => setDeals(res.data.deals || []))
      .catch((err) => console.error('Failed to load deals for calendar:', err));
  }, []);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const apiType =
        primaryTab === 'tasks'
          ? 'task'
          : primaryTab === 'events'
          ? 'meeting'
          : primaryTab === 'calls'
          ? 'call'
          : undefined;

      const res = await api.get('/activities', {
        params: {
          filter: primaryTab === 'calendar' ? 'all' : statusFilter,
          type: apiType,
        },
      });
      setActivities(res.data.activities || []);
      setCounts(res.data.counts || {});
    } catch (err) {
      console.error('Failed to load activities:', err);
    } finally {
      setLoading(false);
    }
  };

  const openLogModalWithDate = (isoLocalDateTime?: string) => {
    setLogError(null);
    if (isoLocalDateTime) {
      setDueDate(isoLocalDateTime);
    }
    if (primaryTab === 'tasks') setType('task');
    else if (primaryTab === 'calls') setType('call');
    else setType('meeting');
    setLogOpen(true);
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus !== 'completed';
    try {
      await api.patch(`/activities/${id}/status`, { completed: newStatus });
      fetchActivities();
    } catch (err) {
      console.error('Failed to toggle status:', err);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      await api.delete(`/activities/${id}`);
      fetchActivities();
    } catch (err) {
      console.error('Failed to delete activity:', err);
    }
  };

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogError(null);
    setLogLoading(true);

    try {
      await api.post('/activities', {
        type,
        subject,
        body,
        priority,
        dueAt: dueDate ? new Date(dueDate) : undefined,
        dealId: dealId || undefined,
      });

      setLogOpen(false);
      setSubject('');
      setBody('');
      setPriority('medium');
      setDueDate('');
      setDealId('');
      fetchActivities();
    } catch (err: any) {
      setLogError(err.response?.data?.error || 'Failed to log activity');
    } finally {
      setLogLoading(false);
    }
  };

  const priorityColor = (p: string) => {
    if (p === 'high') return { bg: '#FEE2E2', text: '#B91C1C', border: '#EF4444' };
    if (p === 'medium') return { bg: '#FFEDD5', text: '#C2410C', border: '#F97316' };
    return { bg: '#FEF9C3', text: '#A16207', border: '#EAB308' };
  };

  const typeIcon = (t: string) => {
    switch (t) {
      case 'call':
        return <CallIcon sx={{ color: '#2563EB' }} />;
      case 'meeting':
        return <MeetingIcon sx={{ color: '#9333EA' }} />;
      case 'note':
        return <NoteIcon sx={{ color: '#D97706' }} />;
      case 'email':
        return <EmailIcon sx={{ color: '#059669' }} />;
      default:
        return <TaskIcon sx={{ color: brandColors.electricViolet }} />;
    }
  };

  return (
    <Box sx={{ maxWidth: 1260, mx: 'auto' }}>
      {/* Unified Bigin-style Top Bar: Calendar | Tasks | Events | Calls  +  Log Activity */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #ECE4F7',
          mb: 2.5,
          gap: 1.5,
        }}
      >
        <Tabs
          value={primaryTab}
          onChange={(_, v) => setPrimaryTab(v)}
          textColor="primary"
          indicatorColor="primary"
          sx={{
            minHeight: 46,
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.9rem',
              minHeight: 46,
              px: 2.2,
            },
          }}
        >
          <Tab
            value="calendar"
            icon={<CalendarIcon sx={{ fontSize: 18 }} />}
            iconPosition="start"
            label="Calendar"
          />
          <Tab value="tasks" label="Tasks" />
          <Tab value="events" label="Events" />
          <Tab value="calls" label="Calls" />
        </Tabs>

        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={() => openLogModalWithDate()}
          sx={{
            bgcolor: brandColors.electricViolet,
            '&:hover': { bgcolor: brandColors.royalIndigo },
            borderRadius: 1.5,
            px: 2,
            py: 0.8,
            fontWeight: 700,
            textTransform: 'none',
            mb: { xs: 1, sm: 0 },
          }}
        >
          Log Activity
        </Button>
      </Box>

      {/* Calendar Tab */}
      {primaryTab === 'calendar' && (
        <ActivityCalendarView
          activities={activities}
          deals={deals}
          onToggleStatus={handleToggleStatus}
          onDeleteActivity={handleDeleteActivity}
          onScheduleForDate={(dt) => openLogModalWithDate(dt)}
        />
      )}

      {/* List Tabs: Tasks | Events | Calls */}
      {primaryTab !== 'calendar' && (
        <Card sx={{ border: '1px solid #ECE4F7' }}>
          <Box sx={{ px: 2.5, py: 1.5, display: 'flex', flexWrap: 'wrap', gap: 1, bgcolor: '#FAF8FD', borderBottom: '1px solid #ECE4F7' }}>
            {[
              { key: 'all', label: 'All' },
              { key: 'today', label: `Due Today (${counts.today || 0})` },
              { key: 'overdue', label: `Overdue (${counts.overdue || 0})` },
              { key: 'upcoming', label: 'Upcoming' },
            ].map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                size="small"
                onClick={() => setStatusFilter(item.key as StatusFilter)}
                sx={{
                  fontWeight: 600,
                  cursor: 'pointer',
                  bgcolor: statusFilter === item.key ? brandColors.royalIndigo : '#FFFFFF',
                  color: statusFilter === item.key ? '#FFFFFF' : brandColors.midnight,
                  border: '1px solid #E8DFF5',
                }}
              />
            ))}
          </Box>

          <CardContent sx={{ p: 0 }}>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress sx={{ color: brandColors.electricViolet }} />
              </Box>
            ) : activities.length === 0 ? (
              <Box sx={{ py: 6, textAlign: 'center' }}>
                <ScheduleIcon sx={{ fontSize: 44, color: brandColors.pastelLilac, mb: 1 }} />
                <Typography variant="subtitle1" fontWeight={600} color={brandColors.midnight}>
                  All caught up!
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  No {primaryTab} scheduled in this view.
                </Typography>
              </Box>
            ) : (
              <List disablePadding>
                {activities.map((a, idx) => {
                  const pColor = priorityColor(a.priority);
                  const isCompleted = a.status === 'completed';

                  return (
                    <React.Fragment key={a.id}>
                      <ListItem
                        sx={{
                          px: 3,
                          py: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          bgcolor: isCompleted ? '#FAFAFA' : '#FFFFFF',
                          borderLeft: `4px solid ${pColor.border}`,
                          '&:hover': { bgcolor: brandColors.tintMist },
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Checkbox
                            checked={isCompleted}
                            onChange={() => handleToggleStatus(a.id, a.status)}
                            sx={{ color: brandColors.lavender, '&.Mui-checked': { color: '#16A34A' } }}
                          />

                          <ListItemIcon sx={{ minWidth: 32 }}>{typeIcon(a.type)}</ListItemIcon>

                          <Box>
                            <Typography
                              variant="subtitle2"
                              fontWeight={600}
                              sx={{
                                textDecoration: isCompleted ? 'line-through' : 'none',
                                color: isCompleted ? 'text.secondary' : brandColors.midnight,
                              }}
                            >
                              {a.subject}
                            </Typography>
                            {a.body && (
                              <Typography variant="caption" color="text.secondary" display="block">
                                {a.body}
                              </Typography>
                            )}
                            <Box sx={{ display: 'flex', gap: 1.5, mt: 0.5, alignItems: 'center' }}>
                              {a.companyName && (
                                <Typography variant="caption" sx={{ color: brandColors.electricViolet, fontWeight: 600 }}>
                                  {a.companyName}
                                </Typography>
                              )}
                              {a.dealName && (
                                <Typography variant="caption" sx={{ color: brandColors.royalIndigo, fontWeight: 600 }}>
                                  • Deal: {a.dealName}
                                </Typography>
                              )}
                              {a.contactName && (
                                <Typography variant="caption" color="text.secondary">
                                  • {a.contactName}
                                </Typography>
                              )}
                              {a.dueAt && (
                                <Typography variant="caption" color="text.secondary">
                                  • {new Date(a.dueAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </Box>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            label={a.priority.toUpperCase()}
                            size="small"
                            sx={{
                              bgcolor: pColor.bg,
                              color: pColor.text,
                              fontWeight: 700,
                              fontSize: '0.68rem',
                              height: 22,
                            }}
                          />
                          <Tooltip title="Remove reminder">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteActivity(a.id)}
                              sx={{ p: 0.5 }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </ListItem>
                      {idx < activities.length - 1 && <Divider sx={{ borderColor: '#ECE4F7' }} />}
                    </React.Fragment>
                  );
                })}
              </List>
            )}
          </CardContent>
        </Card>
      )}

      {/* Log Activity / Reminder Modal */}
      <Dialog open={logOpen} onClose={() => setLogOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleLogActivity}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>Log New Activity</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {logError && <Alert severity="error">{logError}</Alert>}

            <TextField
              select
              label="Activity / Reminder Type"
              fullWidth
              size="small"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <MenuItem value="meeting">Meeting / Event</MenuItem>
              <MenuItem value="call">Call Reminder</MenuItem>
              <MenuItem value="task">Task / Deal Closing Follow-up</MenuItem>
              <MenuItem value="email">Email Follow-up</MenuItem>
              <MenuItem value="note">Internal Note</MenuItem>
            </TextField>

            {deals.length > 0 && (
              <TextField
                select
                label="Link to Deal (Optional)"
                fullWidth
                size="small"
                value={dealId}
                onChange={(e) => setDealId(e.target.value)}
              >
                <MenuItem value="">None</MenuItem>
                {deals.map((d) => (
                  <MenuItem key={d.id || d._id} value={d.id || d._id}>
                    {d.name}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              label="Subject / Action"
              required
              fullWidth
              size="small"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Follow up on contract terms"
            />

            <TextField
              label="Notes / Description"
              fullWidth
              multiline
              rows={2.5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />

            <TextField
              select
              label="Priority"
              fullWidth
              size="small"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <MenuItem value="high">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#EF4444' }} />
                  High
                </Box>
              </MenuItem>
              <MenuItem value="medium">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#F97316' }} />
                  Medium
                </Box>
              </MenuItem>
              <MenuItem value="low">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#EAB308' }} />
                  Low
                </Box>
              </MenuItem>
            </TextField>

            <TextField
              label="Due Date & Time"
              type="datetime-local"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setLogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={logLoading}
              sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
            >
              {logLoading ? <CircularProgress size={20} color="inherit" /> : 'Log Activity'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};
