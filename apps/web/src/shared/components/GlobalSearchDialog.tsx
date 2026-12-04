import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  Box,
  InputBase,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  PersonOutline as ContactIcon,
  BusinessOutlined as CompanyIcon,
  ViewKanbanOutlined as DealIcon,
  EventNoteOutlined as ActivityIcon,
  AddCircleOutline as QuickAddIcon,
  ArrowForward as GoIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrency } from '../../core/utils/currency';

interface GlobalSearchDialogProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResultItem {
  id: string;
  category: 'deal' | 'contact' | 'company' | 'activity' | 'action';
  title: string;
  subtitle?: string;
  badge?: string;
  path: string;
}

export const GlobalSearchDialog: React.FC<GlobalSearchDialogProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const quickActions: SearchResultItem[] = [
    { id: 'act-deals', category: 'action', title: 'Go to Pipelines', subtitle: 'View Kanban board & deals', path: '/deals' },
    { id: 'act-contacts', category: 'action', title: 'Go to Contacts', subtitle: 'Manage leads & customers', path: '/contacts' },
    { id: 'act-companies', category: 'action', title: 'Go to Companies', subtitle: 'Browse accounts & organizations', path: '/companies' },
    { id: 'act-activities', category: 'action', title: 'Go to Activities', subtitle: 'Tasks, calls & calendar', path: '/activities' },
    { id: 'act-reports', category: 'action', title: 'Go to Reports', subtitle: 'Pipeline analytics & forecast', path: '/reports' },
  ];

  useEffect(() => {
    if (open) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [contactsRes, companiesRes, dealsRes, activitiesRes] = await Promise.allSettled([
          api.get('/contacts', { params: { search: trimmed, limit: 5 } }),
          api.get('/companies', { params: { search: trimmed, limit: 5 } }),
          api.get('/deals'),
          api.get('/activities', { params: { filter: 'all' } }),
        ]);

        const items: SearchResultItem[] = [];
        const qLower = trimmed.toLowerCase();

        if (dealsRes.status === 'fulfilled') {
          const matchedDeals = (dealsRes.value.data.deals || [])
            .filter(
              (d: any) =>
                d.name?.toLowerCase().includes(qLower) ||
                d.companyName?.toLowerCase().includes(qLower) ||
                d.contactName?.toLowerCase().includes(qLower)
            )
            .slice(0, 5);
          matchedDeals.forEach((d: any) => {
            items.push({
              id: `deal-${d.id}`,
              category: 'deal',
              title: d.name,
              subtitle: d.companyName || d.contactName || 'Pipeline Deal',
              badge: formatCurrency(d.amount || 0, workspace?.currency),
              path: '/deals',
            });
          });
        }

        if (contactsRes.status === 'fulfilled') {
          (contactsRes.value.data.contacts || []).slice(0, 5).forEach((c: any) => {
            items.push({
              id: `contact-${c.id}`,
              category: 'contact',
              title: `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.email || 'Unnamed Contact',
              subtitle: [c.email, c.jobTitle, c.companyName].filter(Boolean).join(' • '),
              badge: c.lifecycleStage || 'Lead',
              path: `/contacts/${c.id}`,
            });
          });
        }

        if (companiesRes.status === 'fulfilled') {
          (companiesRes.value.data.companies || []).slice(0, 5).forEach((co: any) => {
            items.push({
              id: `company-${co.id}`,
              category: 'company',
              title: co.name,
              subtitle: [co.industry, co.domain].filter(Boolean).join(' • '),
              badge: co.size || 'Company',
              path: `/companies/${co.id}`,
            });
          });
        }

        if (activitiesRes.status === 'fulfilled') {
          const matchedActs = (activitiesRes.value.data.activities || [])
            .filter((a: any) => a.subject?.toLowerCase().includes(qLower))
            .slice(0, 4);
          matchedActs.forEach((a: any) => {
            items.push({
              id: `act-${a.id}`,
              category: 'activity',
              title: a.subject,
              subtitle: `${(a.type || 'task').toUpperCase()} • ${a.completed ? 'Completed' : 'Open'}`,
              badge: a.priority || 'normal',
              path: '/activities',
            });
          });
        }

        setResults(items);
        setSelectedIndex(0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, open, workspace?.currency]);

  const displayedItems = query.trim() ? results : quickActions;

  const handleSelect = (item: SearchResultItem) => {
    onClose();
    navigate(item.path);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (displayedItems.length ? (prev + 1) % displayedItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (displayedItems.length ? (prev - 1 + displayedItems.length) % displayedItems.length : 0));
    } else if (e.key === 'Enter' && displayedItems[selectedIndex]) {
      e.preventDefault();
      handleSelect(displayedItems[selectedIndex]);
    }
  };

  const getIcon = (category: SearchResultItem['category']) => {
    switch (category) {
      case 'deal':
        return <DealIcon sx={{ fontSize: 18, color: brandColors.electricViolet }} />;
      case 'contact':
        return <ContactIcon sx={{ fontSize: 18, color: '#0EA5E9' }} />;
      case 'company':
        return <CompanyIcon sx={{ fontSize: 18, color: '#EC4899' }} />;
      case 'activity':
        return <ActivityIcon sx={{ fontSize: 18, color: '#D97706' }} />;
      default:
        return <QuickAddIcon sx={{ fontSize: 18, color: brandColors.royalIndigo }} />;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: 'hidden',
          border: `1px solid ${brandColors.pastelLilac}`,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)',
          mt: '-12vh',
        },
      }}
    >
      {/* Search Input Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 1.4,
          borderBottom: '1px solid #E2E8F0',
          bgcolor: '#FFFFFF',
        }}
      >
        <SearchIcon sx={{ color: brandColors.electricViolet, mr: 1.5, fontSize: 22 }} />
        <InputBase
          inputRef={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search deals, contacts, companies, activities..."
          fullWidth
          sx={{ fontSize: '0.95rem', color: brandColors.midnight, fontWeight: 500 }}
        />
        {loading && <CircularProgress size={18} sx={{ color: brandColors.electricViolet, mr: 1 }} />}
        <Chip
          label="ESC"
          size="small"
          onClick={onClose}
          sx={{
            height: 22,
            fontSize: '0.65rem',
            fontWeight: 700,
            bgcolor: '#F1F5F9',
            color: '#475569',
            cursor: 'pointer',
          }}
        />
      </Box>

      {/* Results List */}
      <Box sx={{ maxHeight: 380, overflowY: 'auto', bgcolor: '#F8FAFC', p: 1 }}>
        <Typography
          variant="caption"
          sx={{
            px: 1.5,
            py: 0.6,
            display: 'block',
            fontWeight: 700,
            color: '#64748B',
            fontSize: '0.68rem',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
          }}
        >
          {query.trim()
            ? results.length > 0
              ? `Search Results (${results.length})`
              : loading
              ? 'Searching CRM...'
              : 'No matching records found'
            : 'Quick Navigation'}
        </Typography>

        <List disablePadding>
          {displayedItems.map((item, index) => {
            const isSelected = index === selectedIndex;
            return (
              <ListItemButton
                key={item.id}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(index)}
                sx={{
                  borderRadius: 2,
                  mb: 0.4,
                  px: 1.5,
                  py: 0.9,
                  bgcolor: isSelected ? '#FFFFFF' : 'transparent',
                  border: isSelected ? `1px solid ${brandColors.pastelLilac}` : '1px solid transparent',
                  boxShadow: isSelected ? '0 2px 8px rgba(2, 132, 199, 0.08)' : 'none',
                }}
              >
                <ListItemIcon sx={{ minWidth: 34 }}>{getIcon(item.category)}</ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={600} color={brandColors.midnight} sx={{ fontSize: '0.85rem' }}>
                      {item.title}
                    </Typography>
                  }
                  secondary={
                    item.subtitle ? (
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem' }}>
                        {item.subtitle}
                      </Typography>
                    ) : null
                  }
                />
                {item.badge && (
                  <Chip
                    label={item.badge}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      bgcolor: brandColors.tintMist,
                      color: brandColors.royalIndigo,
                      mr: 1,
                    }}
                  />
                )}
                <GoIcon sx={{ fontSize: 15, color: isSelected ? brandColors.electricViolet : '#CBD5E1' }} />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      <Divider />
      <Box
        sx={{
          px: 2,
          py: 0.8,
          bgcolor: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
          Use <strong>↑↓</strong> to navigate, <strong>Enter</strong> to open
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
          Press <strong>Ctrl + K</strong> anytime
        </Typography>
      </Box>
    </Dialog>
  );
};
