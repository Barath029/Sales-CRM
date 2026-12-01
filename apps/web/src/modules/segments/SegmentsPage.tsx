import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Button,
  Chip,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
} from '@mui/material';
import {
  Add as AddIcon,
  FilterList as SegmentIcon,
  AutoAwesome as DynamicIcon,
  People as ContactsIcon,
  CheckCircle as ActiveIcon,
  ArrowForward as OpenIcon,
} from '@mui/icons-material';
import { brandColors } from '../../core/theme/theme';
import { useNavigate } from 'react-router-dom';

const DEFAULT_SEGMENTS = [
  {
    id: 'seg-1',
    name: 'High-Intent Enterprise Leads',
    target: 'Contacts',
    type: 'Dynamic',
    rule: "Lifecycle Stage = 'Qualified' AND Tag contains 'Decision Maker'",
    memberCount: 8,
    lastEvaluated: '5 mins ago',
  },
  {
    id: 'seg-2',
    name: 'Deals Closing in Next 14 Days',
    target: 'Deals',
    type: 'Dynamic',
    rule: "Expected Close <= Today + 14 Days AND Stage != 'Lost'",
    memberCount: 4,
    lastEvaluated: '10 mins ago',
  },
  {
    id: 'seg-3',
    name: 'Key Strategic Accounts',
    target: 'Companies',
    type: 'Dynamic',
    rule: "Annual Revenue >= ₹1,00,00,000 OR Tag = 'Enterprise'",
    memberCount: 2,
    lastEvaluated: '1 hour ago',
  },
  {
    id: 'seg-4',
    name: 'Stale / Rotting Opportunities',
    target: 'Deals',
    type: 'Dynamic',
    rule: "Last Activity > 7 Days Ago AND Stage != 'Won'",
    memberCount: 1,
    lastEvaluated: '30 mins ago',
  },
];

export const SegmentsPage: React.FC = () => {
  const navigate = useNavigate();

  const [segments, setSegments] = useState(DEFAULT_SEGMENTS);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('Contacts');
  const [ruleField, setRuleField] = useState('Lifecycle Stage');
  const [ruleValue, setRuleValue] = useState('Qualified');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const newSeg = {
      id: `seg-${Date.now()}`,
      name,
      target,
      type: 'Dynamic',
      rule: `${ruleField} equals '${ruleValue}'`,
      memberCount: 0,
      lastEvaluated: 'Just now',
    };

    setSegments([newSeg, ...segments]);
    setCreateOpen(false);
    setName('');
  };

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3.5 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} color={brandColors.midnight}>
            Views & Segments
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Find, group, and target records with automatic rule-based criteria
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCreateOpen(true)}
          sx={{
            bgcolor: brandColors.electricViolet,
            '&:hover': { bgcolor: brandColors.royalIndigo },
            borderRadius: 2,
            px: 2.5,
            fontWeight: 700,
          }}
        >
          Create Segment
        </Button>
      </Box>

      {/* Segments Grid */}
      <Grid container spacing={2.5}>
        {segments.map((seg) => (
          <Grid item xs={12} sm={6} key={seg.id}>
            <Card
              sx={{
                border: '1px solid #ECE4F7',
                p: 1,
                transition: 'all 0.2s',
                '&:hover': {
                  borderColor: brandColors.electricViolet,
                  boxShadow: '0 4px 14px rgba(106, 47, 200, 0.08)',
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SegmentIcon sx={{ color: brandColors.electricViolet }} />
                    <Typography variant="subtitle1" fontWeight={700} color={brandColors.midnight}>
                      {seg.name}
                    </Typography>
                  </Box>
                  <Chip
                    icon={<DynamicIcon sx={{ fontSize: '13px !important' }} />}
                    label={seg.type}
                    size="small"
                    sx={{
                      bgcolor: brandColors.tintMist,
                      color: brandColors.electricViolet,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                    }}
                  />
                </Box>

                <Box sx={{ bgcolor: '#FAF8FD', p: 1.5, borderRadius: 2, mb: 2, border: '1px solid #E8DFF5' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                    CRITERIA RULE
                  </Typography>
                  <Typography variant="body2" color={brandColors.midnight} fontWeight={500} sx={{ mt: 0.3 }}>
                    {seg.rule}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 1, borderTop: '1px solid #F2E9FF' }}>
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    {seg.memberCount} matching records
                  </Typography>
                  <Button
                    size="small"
                    endIcon={<OpenIcon fontSize="small" />}
                    onClick={() => navigate(seg.target === 'Deals' ? '/deals' : '/contacts')}
                    sx={{ color: brandColors.electricViolet, fontWeight: 600 }}
                  >
                    View Members
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Create Segment Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>Create Dynamic Segment</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.2, pt: '16px !important' }}>
            <TextField
              label="Segment Name"
              required
              fullWidth
              size="small"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. High Value Leads"
            />

            <TextField
              select
              label="Target Object"
              fullWidth
              size="small"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              <MenuItem value="Contacts">Contacts</MenuItem>
              <MenuItem value="Deals">Deals</MenuItem>
              <MenuItem value="Companies">Companies</MenuItem>
            </TextField>

            <TextField
              select
              label="Filter Field"
              fullWidth
              size="small"
              value={ruleField}
              onChange={(e) => setRuleField(e.target.value)}
            >
              <MenuItem value="Lifecycle Stage">Lifecycle Stage</MenuItem>
              <MenuItem value="Tags">Tags</MenuItem>
              <MenuItem value="Deal Amount">Deal Amount</MenuItem>
              <MenuItem value="Lead Source">Lead Source</MenuItem>
            </TextField>

            <TextField
              label="Match Value"
              required
              fullWidth
              size="small"
              value={ruleValue}
              onChange={(e) => setRuleValue(e.target.value)}
              placeholder="e.g. Qualified"
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setCreateOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
            >
              Save Segment
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};
