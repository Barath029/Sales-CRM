import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  FormControlLabel,
  Grid,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  ChevronLeft as PrevIcon,
  ChevronRight as NextIcon,
  DeleteOutline as DeleteIcon,
  CheckCircleOutline as CompleteIcon,
} from '@mui/icons-material';
import { brandColors } from '../../core/theme/theme';
import { formatCurrency } from '../../core/utils/currency';
import { useAuth } from '../../core/auth/AuthContext';

export interface CalendarEvent {
  id: string;
  kind: 'activity' | 'deal_closing';
  category: 'tasks' | 'events' | 'calls' | 'deals';
  title: string;
  subtitle?: string;
  dateKey: string;
  timeLabel: string;
  hour: number;
  sortTime: number;
  status?: string;
  priority: 'high' | 'medium' | 'low';
  companyName?: string;
  contactName?: string;
  dealName?: string;
  amount?: number;
  dealStatus?: 'open' | 'closed_prior' | 'closed_ontime' | 'closed_late';
}

interface ActivityCalendarViewProps {
  activities: any[];
  deals: any[];
  onToggleStatus: (id: string, currentStatus: string) => void;
  onDeleteActivity: (id: string) => void;
  onScheduleForDate: (isoLocalDateTime: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MINI_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const CATEGORY_STYLES: Record<
  CalendarEvent['category'],
  { dot: string; label: string }
> = {
  tasks: { dot: '#F59E0B', label: 'Tasks' },
  events: { dot: '#3B82F6', label: 'Events / Meetings' },
  calls: { dot: '#7C3AED', label: 'Calls' },
  deals: { dot: '#6A2FC8', label: 'Deal Closings' },
};

const PRIORITY_STYLES: Record<
  'high' | 'medium' | 'low',
  { bg: string; border: string; text: string; label: string }
> = {
  high: { bg: '#FEE2E2', border: '#EF4444', text: '#B91C1C', label: 'High' },
  medium: { bg: '#FFEDD5', border: '#F97316', text: '#C2410C', label: 'Medium' },
  low: { bg: '#FEF9C3', border: '#EAB308', text: '#A16207', label: 'Low' },
};

const DEAL_CLOSE_STYLE = {
  bg: '#F2E9FF',
  border: brandColors.electricViolet,
  text: brandColors.royalIndigo,
};

const DEAL_CLOSED_EARLY_STYLE = {
  bg: '#DCFCE7',
  border: '#16A34A',
  text: '#15803D',
};

const DEAL_CLOSED_LATE_STYLE = {
  bg: '#FFEDD5',
  border: '#F97316',
  text: '#C2410C',
};

function getEventStyle(ev: CalendarEvent) {
  if (ev.kind === 'deal_closing') {
    if (ev.dealStatus === 'closed_prior' || ev.dealStatus === 'closed_ontime') {
      return DEAL_CLOSED_EARLY_STYLE;
    }
    if (ev.dealStatus === 'closed_late') {
      return DEAL_CLOSED_LATE_STYLE;
    }
    return DEAL_CLOSE_STYLE;
  }
  return PRIORITY_STYLES[ev.priority] || PRIORITY_STYLES.medium;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function mapActivityCategory(type: string): CalendarEvent['category'] {
  if (type === 'call') return 'calls';
  if (type === 'meeting') return 'events';
  return 'tasks';
}

function normalizePriority(p?: string): 'high' | 'medium' | 'low' {
  if (p === 'high' || p === 'low') return p;
  return 'medium';
}

export const ActivityCalendarView: React.FC<ActivityCalendarViewProps> = ({
  activities,
  deals,
  onToggleStatus,
  onDeleteActivity,
  onScheduleForDate,
}) => {
  const { workspace } = useAuth();
  const today = new Date();
  const todayKey = toLocalDateKey(today);

  const [calMode, setCalMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const [enabledCategories, setEnabledCategories] = useState<Record<CalendarEvent['category'], boolean>>({
    tasks: true,
    events: true,
    calls: true,
    deals: true,
  });

  const toggleCategory = (cat: CalendarEvent['category']) => {
    setEnabledCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  // Build unified events map filtered by sidebar checkboxes
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const pushEvent = (ev: CalendarEvent) => {
      if (!enabledCategories[ev.category]) return;
      const list = map.get(ev.dateKey) || [];
      list.push(ev);
      map.set(ev.dateKey, list);
    };

    for (const a of activities) {
      if (!a.dueAt) continue;
      const d = new Date(a.dueAt);
      if (Number.isNaN(d.getTime())) continue;
      pushEvent({
        id: a.id,
        kind: 'activity',
        category: mapActivityCategory(a.type),
        title: a.subject,
        subtitle: a.body || undefined,
        dateKey: toLocalDateKey(d),
        timeLabel: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        hour: d.getHours(),
        sortTime: d.getTime(),
        status: a.status,
        priority: normalizePriority(a.priority),
        companyName: a.companyName,
        contactName: a.contactName,
        dealName: a.dealName,
      });
    }

    for (const deal of deals) {
      if (!deal.expectedClose) continue;
      const d = new Date(deal.expectedClose);
      if (Number.isNaN(d.getTime())) continue;

      const isClosed = deal.stageId === 'won' || deal.stageId === 'lost' || Boolean(deal.closedAt);
      let title = `Close: ${deal.name}`;
      let timeLabel = 'Closing Target';
      let subtitle: string | undefined = deal.stageId ? `Stage: ${String(deal.stageId).replace(/_/g, ' ')}` : undefined;
      let dealStatus: CalendarEvent['dealStatus'] = 'open';

      if (isClosed) {
        const targetDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const closedDateObj = deal.closedAt ? new Date(deal.closedAt) : new Date();
        const closedDay = new Date(
          closedDateObj.getFullYear(),
          closedDateObj.getMonth(),
          closedDateObj.getDate()
        ).getTime();

        if (closedDay < targetDay) {
          dealStatus = 'closed_prior';
          title = `Completed Prior: ${deal.name}`;
          timeLabel = 'Prior to mentioned timeline';
          subtitle = undefined;
        } else if (closedDay === targetDay) {
          dealStatus = 'closed_ontime';
          title = `Completed On Time: ${deal.name}`;
          timeLabel = 'On mentioned timeline';
          subtitle = undefined;
        } else {
          dealStatus = 'closed_late';
          title = `Completed Late: ${deal.name}`;
          timeLabel = 'After mentioned timeline';
          subtitle = undefined;
        }
      }

      pushEvent({
        id: `deal-${deal.id || deal._id}`,
        kind: 'deal_closing',
        category: 'deals',
        title,
        subtitle,
        dateKey: toLocalDateKey(d),
        timeLabel,
        hour: 9,
        sortTime: d.getTime(),
        priority: 'high',
        companyName: deal.companyName,
        amount: deal.amount,
        dealStatus,
      });
    }

    for (const [, list] of map) {
      list.sort((a, b) => a.sortTime - b.sortTime);
    }
    return map;
  }, [activities, deals, enabledCategories]);

  // Grid for Month view & Mini Calendar (only current month's rows)
  const monthGridDays = useMemo(() => {
    const y = cursorDate.getFullYear();
    const m = cursorDate.getMonth();
    const first = new Date(y, m, 1);
    const leadingEmpty = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const totalCells = Math.ceil((leadingEmpty + daysInMonth) / 7) * 7;
    const start = new Date(y, m, 1 - leadingEmpty);
    return Array.from({ length: totalCells }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return { date: d, dateKey: toLocalDateKey(d), isCurrentMonth: d.getMonth() === m };
    });
  }, [cursorDate]);

  // 7-day array for Week view
  const weekDays = useMemo(() => {
    const start = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() - cursorDate.getDay()
    );
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return { date: d, dateKey: toLocalDateKey(d) };
    });
  }, [cursorDate]);

  const handleNavigate = (dir: -1 | 1) => {
    setCursorDate((prev) => {
      if (calMode === 'month') return new Date(prev.getFullYear(), prev.getMonth() + dir, 1);
      if (calMode === 'week') return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + dir * 7);
      const next = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + dir);
      setSelectedDateKey(toLocalDateKey(next));
      return next;
    });
  };

  const handleToday = () => {
    const now = new Date();
    setCursorDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    setSelectedDateKey(toLocalDateKey(now));
  };

  const headerTitle =
    calMode === 'day'
      ? cursorDate.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })
      : cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const selectedEvents = eventsByDate.get(selectedDateKey) || [];

  return (
    <Card sx={{ border: '1px solid #ECE4F7', overflow: 'hidden' }}>
      {/* Calendar Toolbar */}
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          bgcolor: '#FFFFFF',
          borderBottom: '1px solid #ECE4F7',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={handleToday}
            sx={{
              borderRadius: 5,
              px: 2,
              textTransform: 'none',
              fontWeight: 600,
              borderColor: brandColors.electricViolet,
              color: brandColors.electricViolet,
              '&:hover': { bgcolor: brandColors.tintMist, borderColor: brandColors.royalIndigo },
            }}
          >
            Today
          </Button>
          <IconButton size="small" onClick={() => handleNavigate(-1)}>
            <PrevIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => handleNavigate(1)}>
            <NextIcon fontSize="small" />
          </IconButton>
          <Typography variant="subtitle1" fontWeight={700} color={brandColors.midnight} sx={{ ml: 0.5 }}>
            {headerTitle}
          </Typography>
        </Box>

        <ToggleButtonGroup
          size="small"
          exclusive
          value={calMode}
          onChange={(_, v) => {
            if (v) setCalMode(v);
          }}
          sx={{ bgcolor: '#F8F5FD', borderRadius: 1.5 }}
        >
          <ToggleButton value="month" sx={{ textTransform: 'none', fontWeight: 600, px: 1.75 }}>
            Month
          </ToggleButton>
          <ToggleButton value="week" sx={{ textTransform: 'none', fontWeight: 600, px: 1.75 }}>
            Week
          </ToggleButton>
          <ToggleButton value="day" sx={{ textTransform: 'none', fontWeight: 600, px: 1.75 }}>
            Day
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Main Grid + Right Sidebar */}
      <Grid container>
        {/* Left Main Calendar Area */}
        <Grid item xs={12} md={8.5} lg={9} sx={{ borderRight: { md: '1px solid #ECE4F7' } }}>
          {calMode === 'month' && (
            <>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  borderBottom: '1px solid #ECE4F7',
                  bgcolor: '#FAF8FD',
                }}
              >
                {WEEKDAYS.map((d) => (
                  <Box key={d} sx={{ py: 1, textAlign: 'center' }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      {d}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  bgcolor: '#ECE4F7',
                  gap: '1px',
                }}
              >
                {monthGridDays.map(({ date, dateKey, isCurrentMonth }) => {
                  if (!isCurrentMonth) {
                    return <Box key={dateKey} sx={{ minHeight: 96, bgcolor: '#FAFAFC' }} />;
                  }
                  const dayEvents = eventsByDate.get(dateKey) || [];
                  const isToday = dateKey === todayKey;
                  const isSelected = dateKey === selectedDateKey;
                  return (
                    <Box
                      key={dateKey}
                      onClick={() => setSelectedDateKey(dateKey)}
                      sx={{
                        minHeight: 96,
                        p: 0.75,
                        bgcolor: isSelected ? '#F8F4FF' : isCurrentMonth ? '#FFFFFF' : '#FAFAFC',
                        outline: isSelected ? `2px solid ${brandColors.electricViolet}` : 'none',
                        outlineOffset: '-2px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.4,
                        '&:hover': {
                          bgcolor: '#FAF7FF',
                          '& .day-add': { opacity: 1 },
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography
                          variant="caption"
                          sx={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: isToday || isSelected ? 700 : 600,
                            bgcolor: isToday ? brandColors.electricViolet : 'transparent',
                            color: isToday ? '#fff' : isCurrentMonth ? brandColors.midnight : 'text.disabled',
                          }}
                        >
                          {date.getDate()}
                        </Typography>
                        <Tooltip title="Schedule reminder">
                          <IconButton
                            size="small"
                            className="day-add"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDateKey(dateKey);
                              onScheduleForDate(`${dateKey}T09:00`);
                            }}
                            sx={{ opacity: 0, p: 0.2, color: brandColors.electricViolet }}
                          >
                            <AddIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>

                      {dayEvents.slice(0, 2).map((ev) => {
                        const s = getEventStyle(ev);
                        return (
                          <Box
                            key={ev.id}
                            sx={{
                              px: 0.6,
                              py: 0.25,
                              borderRadius: 0.75,
                              bgcolor: s.bg,
                              borderLeft: `3px solid ${s.border}`,
                              color: s.text,
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              textDecoration: ev.status === 'completed' ? 'line-through' : 'none',
                              opacity: ev.status === 'completed' ? 0.65 : 1,
                            }}
                          >
                            {ev.kind === 'activity' ? `${ev.timeLabel} · ` : ''}
                            {ev.title}
                          </Box>
                        );
                      })}
                      {dayEvents.length > 2 && (
                        <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 700, color: brandColors.electricViolet, px: 0.5 }}>
                          +{dayEvents.length - 2} more
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Box>
            </>
          )}

          {calMode === 'week' && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                minHeight: 460,
                bgcolor: '#ECE4F7',
                gap: '1px',
              }}
            >
              {weekDays.map(({ date, dateKey }) => {
                const dayEvents = eventsByDate.get(dateKey) || [];
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDateKey;
                return (
                  <Box
                    key={dateKey}
                    onClick={() => setSelectedDateKey(dateKey)}
                    sx={{
                      bgcolor: isSelected ? '#F8F4FF' : '#FFFFFF',
                      p: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.75,
                      cursor: 'pointer',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 0.5, borderBottom: '1px solid #F1EDF8' }}>
                      <Typography variant="caption" fontWeight={700} color={isToday ? brandColors.electricViolet : 'text.secondary'}>
                        {WEEKDAYS[date.getDay()]} {date.getDate()}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          onScheduleForDate(`${dateKey}T09:00`);
                        }}
                        sx={{ p: 0.25, color: brandColors.electricViolet }}
                      >
                        <AddIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </Box>
                    {dayEvents.map((ev) => {
                      const s = getEventStyle(ev);
                      return (
                        <Box
                          key={ev.id}
                          sx={{
                            p: 0.75,
                            borderRadius: 1,
                            bgcolor: s.bg,
                            borderLeft: `3px solid ${s.border}`,
                            color: s.text,
                            fontSize: '0.72rem',
                            fontWeight: 600,
                          }}
                        >
                          <Typography variant="caption" display="block" sx={{ fontSize: '0.64rem', opacity: 0.85 }}>
                            {ev.timeLabel}
                          </Typography>
                          {ev.title}
                        </Box>
                      );
                    })}
                  </Box>
                );
              })}
            </Box>
          )}

          {calMode === 'day' && (
            <Box sx={{ p: 2.5, minHeight: 460 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} color={brandColors.midnight}>
                  Schedule for {cursorDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                </Typography>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => onScheduleForDate(`${toLocalDateKey(cursorDate)}T09:00`)}
                  sx={{ bgcolor: brandColors.electricViolet, textTransform: 'none', fontWeight: 600 }}
                >
                  Add Reminder
                </Button>
              </Box>
              {(eventsByDate.get(toLocalDateKey(cursorDate)) || []).length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
                  No reminders, calls, or meetings scheduled for this day.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {(eventsByDate.get(toLocalDateKey(cursorDate)) || []).map((ev) => {
                    const s = getEventStyle(ev);
                    return (
                      <Box
                        key={ev.id}
                        sx={{
                          p: 1.5,
                          borderRadius: 1.5,
                          border: '1px solid #ECE4F7',
                          borderLeft: `4px solid ${s.border}`,
                          bgcolor: s.bg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1.5,
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {ev.kind === 'activity' && (
                            <Checkbox
                              size="small"
                              checked={ev.status === 'completed'}
                              onChange={() => onToggleStatus(ev.id, ev.status || 'pending')}
                            />
                          )}
                          <Box>
                            <Typography variant="body2" fontWeight={700} color={s.text}>
                              {ev.title}
                            </Typography>
                            {ev.subtitle && (
                              <Typography variant="caption" color="text.secondary">
                                {ev.subtitle}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <Box sx={{ px: 1, py: 0.25, borderRadius: 1, bgcolor: '#FFFFFF', color: s.text, fontSize: '0.7rem', fontWeight: 700 }}>
                            {ev.timeLabel}
                          </Box>
                          {ev.kind === 'activity' && (
                            <Tooltip title="Remove reminder">
                              <IconButton size="small" color="error" onClick={() => onDeleteActivity(ev.id)} sx={{ p: 0.4 }}>
                                <DeleteIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Box>
          )}
        </Grid>

        {/* Right Sidebar: Mini Calendar + Activity Types + Priority Legend + Selected Day Agenda */}
        <Grid item xs={12} md={3.5} lg={3} sx={{ p: 2, bgcolor: '#FAF8FD' }}>
          {/* Mini Month Calendar */}
          <Typography variant="caption" fontWeight={700} color={brandColors.midnight} sx={{ display: 'block', mb: 1 }}>
            {cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.3, mb: 2 }}>
            {MINI_WEEKDAYS.map((w, idx) => (
              <Typography key={idx} variant="caption" textAlign="center" color="text.secondary" sx={{ fontSize: '0.68rem', fontWeight: 700 }}>
                {w}
              </Typography>
            ))}
            {monthGridDays.map(({ date, dateKey, isCurrentMonth }) => {
              if (!isCurrentMonth) {
                return <Box key={dateKey} sx={{ height: 26 }} />;
              }
              const hasEvents = (eventsByDate.get(dateKey) || []).length > 0;
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDateKey;
              return (
                <Box
                  key={dateKey}
                  onClick={() => {
                    setSelectedDateKey(dateKey);
                    setCursorDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
                  }}
                  sx={{
                    height: 26,
                    borderRadius: '50%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    bgcolor: isToday
                      ? brandColors.electricViolet
                      : isSelected
                      ? '#E5D5FA'
                      : 'transparent',
                    color: isToday ? '#fff' : isCurrentMonth ? brandColors.midnight : 'text.disabled',
                    fontSize: '0.7rem',
                    fontWeight: isToday || isSelected ? 700 : 500,
                    position: 'relative',
                    '&:hover': { bgcolor: isToday ? brandColors.electricViolet : '#EFE7FA' },
                  }}
                >
                  {date.getDate()}
                  {hasEvents && !isToday && (
                    <Box
                      sx={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        bgcolor: brandColors.electricViolet,
                        position: 'absolute',
                        bottom: 1,
                      }}
                    />
                  )}
                </Box>
              );
            })}
          </Box>

          {/* Activity Types Checkboxes */}
          <Typography variant="caption" fontWeight={700} color={brandColors.midnight} sx={{ display: 'block', mb: 0.5 }}>
            Activity Types
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', mb: 1.5 }}>
            {(['tasks', 'events', 'calls', 'deals'] as const).map((cat) => {
              const s = CATEGORY_STYLES[cat];
              return (
                <FormControlLabel
                  key={cat}
                  control={
                    <Checkbox
                      size="small"
                      checked={enabledCategories[cat]}
                      onChange={() => toggleCategory(cat)}
                      sx={{
                        py: 0.3,
                        color: s.dot,
                        '&.Mui-checked': { color: s.dot },
                      }}
                    />
                  }
                  label={
                    <Typography variant="caption" fontWeight={600} color={brandColors.midnight}>
                      {s.label}
                    </Typography>
                  }
                />
              );
            })}
          </Box>

          {/* Priority Color Legend */}
          <Box sx={{ borderTop: '1px solid #ECE4F7', pt: 1.25, mb: 1.5 }}>
            <Typography variant="caption" fontWeight={700} color={brandColors.midnight} sx={{ display: 'block', mb: 0.6 }}>
              Reminder Priority
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap' }}>
              {(['high', 'medium', 'low'] as const).map((p) => {
                const ps = PRIORITY_STYLES[p];
                return (
                  <Box key={p} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: ps.border }} />
                    <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      {ps.label}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>

          {/* Selected Day Quick Agenda */}
          <Box sx={{ borderTop: '1px solid #ECE4F7', pt: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="caption" fontWeight={700} color={brandColors.midnight}>
                {selectedDateKey === todayKey ? 'Today' : selectedDateKey} ({selectedEvents.length})
              </Typography>
              <Button
                size="small"
                startIcon={<AddIcon sx={{ fontSize: 14 }} />}
                onClick={() => onScheduleForDate(`${selectedDateKey}T09:00`)}
                sx={{ textTransform: 'none', fontSize: '0.72rem', fontWeight: 700, color: brandColors.electricViolet, p: 0.3 }}
              >
                Add
              </Button>
            </Box>

            {selectedEvents.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                No scheduled items.
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                {selectedEvents.map((ev) => {
                  const s = getEventStyle(ev);
                  return (
                    <Box
                      key={ev.id}
                      sx={{
                        p: 1,
                        borderRadius: 1.5,
                        bgcolor: s.bg,
                        border: '1px solid #ECE4F7',
                        borderLeft: `3.5px solid ${s.border}`,
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 0.75,
                      }}
                    >
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="caption" fontWeight={700} color={s.text} display="block">
                          {ev.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', display: 'block' }}>
                          {ev.timeLabel}
                          {ev.amount !== undefined ? ` · ${formatCurrency(ev.amount, workspace?.currency)}` : ''}
                          {ev.companyName ? ` · ${ev.companyName}` : ''}
                        </Typography>
                        {ev.kind === 'deal_closing' && ev.subtitle && (
                          <Typography variant="caption" sx={{ fontSize: '0.66rem', color: s.text, fontWeight: 600, display: 'block', mt: 0.2 }}>
                            {ev.subtitle}
                          </Typography>
                        )}
                      </Box>
                      {ev.kind === 'activity' && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.2, flexShrink: 0 }}>
                          <Tooltip title="Mark as completed">
                            <IconButton
                              size="small"
                              onClick={() => onToggleStatus(ev.id, ev.status || 'pending')}
                              sx={{ p: 0.3, color: '#16A34A', '&:hover': { bgcolor: '#DCFCE7' } }}
                            >
                              <CompleteIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Remove reminder">
                            <IconButton
                              size="small"
                              onClick={() => onDeleteActivity(ev.id)}
                              sx={{ p: 0.3, color: '#DC2626', '&:hover': { bgcolor: '#FEE2E2' } }}
                            >
                              <DeleteIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      )}
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>
        </Grid>
      </Grid>
    </Card>
  );
};
