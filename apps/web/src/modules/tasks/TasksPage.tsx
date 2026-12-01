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
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Alert,
} from '@mui/material';
import {
  Add as AddIcon,
  CheckCircleOutline as TaskIcon,
  PhoneInTalk as CallIcon,
  Event as MeetingIcon,
  Description as NoteIcon,
  Email as EmailIcon,
  Flag as FlagIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';

export const TasksPage: React.FC = () => {
  const [activities, setActivities] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>({ today: 0, overdue: 0, completed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'today' | 'overdue' | 'upcoming'>('today');
  const [typeFilter, setTypeFilter] = useState('all');

  // Log activity modal
  const [logOpen, setLogOpen] = useState(false);
  const [type, setType] = useState('task');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState<string | null>(null);

  useEffect(() => {
    fetchActivities();
  }, [activeTab, typeFilter]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const res = await api.get('/activities', {
        params: {
          filter: activeTab,
          type: typeFilter !== 'all' ? typeFilter : undefined,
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

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus !== 'completed';
    try {
      await api.patch(`/activities/${id}/status`, { completed: newStatus });
      fetchActivities();
    } catch (err) {
      console.error('Failed to toggle status:', err);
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
      });

      setLogOpen(false);
      setSubject('');
      setBody('');
      setPriority('medium');
      setDueDate('');
      fetchActivities();
    } catch (err: any) {
      setLogError(err.response?.data?.error || 'Failed to log activity');
    } finally {
      setLogLoading(false);
    }
  };

  const priorityColor = (p: string) => {
    if (p === 'high') return { bg: '#FEE2E2', text: '#DC2626' };
    if (p === 'medium') return { bg: '#FEF3C7', text: '#D97706' };
    return { bg: '#F1F5F9', text: '#64748B' };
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
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} color={brandColors.midnight}>
            Activities & Tasks
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Daily work schedule, overdue follow-ups, and customer touchpoint logs
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setLogOpen(true)}
          sx={{
            bgcolor: brandColors.electricViolet,
            '&:hover': { bgcolor: brandColors.royalIndigo },
            borderRadius: 2,
            px: 2.5,
            fontWeight: 700,
          }}
        >
          Log Activity
        </Button>
      </Box>

      {/* Tabs */}
      <Card sx={{ border: '1px solid #ECE4F7', mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          textColor="primary"
          indicatorColor="primary"
          sx={{ px: 2, borderBottom: '1px solid #ECE4F7' }}
        >
          <Tab value="today" label={`Due Today (${counts.today})`} sx={{ fontWeight: 600 }} />
          <Tab value="overdue" label={`Overdue (${counts.overdue})`} sx={{ fontWeight: 600, color: counts.overdue > 0 ? '#DC2626 !important' : undefined }} />
          <Tab value="upcoming" label="Upcoming" sx={{ fontWeight: 600 }} />
          <Tab value="all" label="All Activities" sx={{ fontWeight: 600 }} />
        </Tabs>

        {/* Type Filter Chips */}
        <Box sx={{ p: 2, display: 'flex', gap: 1, bgcolor: '#FAF8FD' }}>
          {['all', 'task', 'call', 'meeting', 'note'].map((tp) => (
            <Chip
              key={tp}
              label={tp.toUpperCase()}
              size="small"
              onClick={() => setTypeFilter(tp)}
              sx={{
                fontWeight: 600,
                cursor: 'pointer',
                bgcolor: typeFilter === tp ? brandColors.royalIndigo : '#FFFFFF',
                color: typeFilter === tp ? '#FFFFFF' : brandColors.midnight,
                border: '1px solid #E8DFF5',
              }}
            />
          ))}
        </Box>

        {/* Activity List */}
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
                No activities pending in this view.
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
                            {a.contactName && (
                              <Typography variant="caption" color="text.secondary">
                                • {a.contactName}
                              </Typography>
                            )}
                            {a.dueAt && (
                              <Typography variant="caption" color="text.secondary">
                                • Due: {new Date(a.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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

      {/* Log Activity Modal */}
      <Dialog open={logOpen} onClose={() => setLogOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleLogActivity}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>Log New Activity</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {logError && <Alert severity="error">{logError}</Alert>}

            <TextField
              select
              label="Activity Type"
              fullWidth
              size="small"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <MenuItem value="task">Task / To-Do</MenuItem>
              <MenuItem value="call">Call Log</MenuItem>
              <MenuItem value="meeting">Meeting</MenuItem>
              <MenuItem value="note">Internal Note</MenuItem>
            </TextField>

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
              <MenuItem value="high">High</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="low">Low</MenuItem>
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
