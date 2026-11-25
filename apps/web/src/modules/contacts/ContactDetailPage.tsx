import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Button,
  Chip,
  Avatar,
  TextField,
  MenuItem,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Tab,
  Tabs,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Business as BusinessIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  NoteAdd as NoteIcon,
  CheckCircle as CheckIcon,
  Edit as EditIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';

export const ContactDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [contact, setContact] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);

  // Quick note state
  const [noteBody, setNoteBody] = useState('');
  const [notes, setNotes] = useState<any[]>([]);

  // Editing state for profile fields
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [stage, setStage] = useState('Lead');

  useEffect(() => {
    fetchContact();
  }, [id]);

  const fetchContact = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/contacts/${id}`);
      const c = res.data.contact;
      setContact(c);
      setFirstName(c.firstName);
      setLastName(c.lastName || '');
      setJobTitle(c.jobTitle || '');
      setEmail(c.email || '');
      setPhone(c.phone || '');
      setStage(c.lifecycleStage);
    } catch (err) {
      console.error('Failed to load contact:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      await api.patch(`/contacts/${id}`, {
        firstName,
        lastName,
        jobTitle,
        email,
        phone,
        lifecycleStage: stage,
      });
      setEditing(false);
      fetchContact();
    } catch (err) {
      console.error('Failed to update contact:', err);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;

    const newNote = {
      id: Date.now().toString(),
      body: noteBody,
      createdAt: new Date().toISOString(),
      author: 'You',
    };
    setNotes([newNote, ...notes]);
    setNoteBody('');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress sx={{ color: brandColors.electricViolet }} />
      </Box>
    );
  }

  if (!contact) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6">Contact not found</Typography>
        <Button onClick={() => navigate('/contacts')} sx={{ mt: 2 }}>
          Back to Contacts
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1300, mx: 'auto' }}>
      {/* Top Bar with Back Button */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <IconButton onClick={() => navigate('/contacts')} sx={{ color: brandColors.royalIndigo }}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={700} color={brandColors.midnight}>
          {contact.name}
        </Typography>
        <Chip
          label={contact.lifecycleStage}
          size="small"
          sx={{
            bgcolor: brandColors.tintMist,
            color: brandColors.electricViolet,
            border: `1px solid ${brandColors.pastelLilac}`,
            fontWeight: 700,
          }}
        />
      </Box>

      {/* 3-ZONE LAYOUT */}
      <Grid container spacing={3}>
        {/* ZONE 1 (LEFT): Profile Fields */}
        <Grid item xs={12} md={3.5}>
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', mb: 3 }}>
                <Avatar
                  sx={{
                    width: 72,
                    height: 72,
                    bgcolor: brandColors.royalIndigo,
                    color: '#FFFFFF',
                    fontSize: '1.8rem',
                    fontWeight: 700,
                    mb: 1.5,
                    border: `3px solid ${brandColors.pastelLilac}`,
                  }}
                >
                  {contact.firstName?.[0]?.toUpperCase()}
                </Avatar>
                <Typography variant="h6" fontWeight={700} color={brandColors.midnight}>
                  {contact.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {contact.jobTitle || 'No title set'}
                </Typography>
              </Box>

              <Divider sx={{ mb: 2.5 }} />

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight}>
                  Profile Details
                </Typography>
                <IconButton size="small" onClick={() => (editing ? handleSaveProfile() : setEditing(true))}>
                  {editing ? <SaveIcon sx={{ color: brandColors.electricViolet }} /> : <EditIcon fontSize="small" />}
                </IconButton>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {editing ? (
                  <>
                    <TextField
                      label="First Name"
                      size="small"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                    <TextField
                      label="Last Name"
                      size="small"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                    <TextField
                      label="Job Title"
                      size="small"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                    />
                    <TextField
                      label="Email"
                      size="small"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <TextField
                      label="Phone"
                      size="small"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                    <TextField
                      select
                      label="Lifecycle Stage"
                      size="small"
                      value={stage}
                      onChange={(e) => setStage(e.target.value)}
                    >
                      <MenuItem value="Lead">Lead</MenuItem>
                      <MenuItem value="Qualified">Qualified</MenuItem>
                      <MenuItem value="Customer">Customer</MenuItem>
                      <MenuItem value="Lost / Inactive">Lost / Inactive</MenuItem>
                    </TextField>
                    <Button
                      variant="contained"
                      onClick={handleSaveProfile}
                      sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
                    >
                      Save Changes
                    </Button>
                  </>
                ) : (
                  <>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        EMAIL
                      </Typography>
                      <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                        {contact.email || '—'}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        PHONE
                      </Typography>
                      <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                        {contact.phone || '—'}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        OWNER
                      </Typography>
                      <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                        {contact.ownerName || 'Unassigned'}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        LEAD SOURCE
                      </Typography>
                      <Typography variant="body2" color={brandColors.midnight} fontWeight={500}>
                        {contact.source || 'Manual'}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        CREATED ON
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(contact.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                  </>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* ZONE 2 (CENTER): Unified Timeline */}
        <Grid item xs={12} md={5.5}>
          <Card sx={{ border: '1px solid #ECE4F7', minHeight: 500 }}>
            <Box sx={{ borderBottom: 1, borderColor: '#ECE4F7', px: 2 }}>
              <Tabs
                value={activeTab}
                onChange={(_, v) => setActiveTab(v)}
                textColor="primary"
                indicatorColor="primary"
              >
                <Tab label="Activity Timeline" sx={{ fontWeight: 600 }} />
                <Tab label="Notes" sx={{ fontWeight: 600 }} />
              </Tabs>
            </Box>

            <CardContent sx={{ p: 3 }}>
              {/* Quick Note Box */}
              <Box component="form" onSubmit={handleAddNote} sx={{ mb: 3 }}>
                <TextField
                  placeholder="Log a note or call update (e.g. Discussed pricing options with decision maker)..."
                  fullWidth
                  multiline
                  rows={2}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    size="small"
                    startIcon={<NoteIcon />}
                    disabled={!noteBody.trim()}
                    sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo } }}
                  >
                    Log Note
                  </Button>
                </Box>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {/* Timeline Items */}
              <List disablePadding>
                {/* System Created Event */}
                <ListItem sx={{ px: 1, py: 1.5, alignItems: 'flex-start' }}>
                  <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                    <CheckIcon color="success" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle2" fontWeight={600}>
                        Contact record created
                      </Typography>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary">
                        {new Date(contact.createdAt).toLocaleString()}
                      </Typography>
                    }
                  />
                </ListItem>

                {/* Logged Notes */}
                {notes.map((n) => (
                  <ListItem key={n.id} sx={{ px: 1, py: 1.5, alignItems: 'flex-start' }}>
                    <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                      <NoteIcon sx={{ color: brandColors.electricViolet }} fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography variant="body2" fontWeight={500} color={brandColors.midnight}>
                          {n.body}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">
                          Logged by {n.author} • {new Date(n.createdAt).toLocaleTimeString()}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* ZONE 3 (RIGHT): Linked Company and Deals */}
        <Grid item xs={12} md={3}>
          {/* Associated Company Card */}
          <Card sx={{ border: '1px solid #ECE4F7', mb: 2.5 }}>
            <CardHeader
              title="Company"
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight }}
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 2.5 }}>
              {contact.company ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <BusinessIcon sx={{ color: brandColors.electricViolet }} />
                    <Typography
                      variant="subtitle2"
                      fontWeight={700}
                      sx={{ cursor: 'pointer', color: brandColors.electricViolet }}
                      onClick={() => navigate(`/companies/${contact.companyId}`)}
                    >
                      {contact.company.name}
                    </Typography>
                  </Box>
                  {contact.company.domain && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Domain: {contact.company.domain}
                    </Typography>
                  )}
                  {contact.company.industry && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Industry: {contact.company.industry}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Box sx={{ textAlign: 'center', py: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    No company linked.
                  </Typography>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/companies')}
                    sx={{ color: brandColors.electricViolet, mt: 0.5 }}
                  >
                    Link Company
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Associated Deals Card */}
          <Card sx={{ border: '1px solid #ECE4F7' }}>
            <CardHeader
              title="Deals"
              titleTypographyProps={{ variant: 'subtitle2', fontWeight: 700, color: brandColors.midnight }}
              action={
                <Button size="small" onClick={() => navigate('/deals')} sx={{ color: brandColors.electricViolet }}>
                  + Deal
                </Button>
              }
            />
            <Divider sx={{ borderColor: '#ECE4F7' }} />
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 1 }}>
                No active deals linked yet.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
