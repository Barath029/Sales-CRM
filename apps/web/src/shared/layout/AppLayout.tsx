import React, { useState, useEffect } from 'react';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  Divider,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Chip,
  Button,
  Tooltip,
  ListItemIcon,
  Badge,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from '@mui/material';
import {
  ViewKanbanOutlined as PipelinesIcon,
  HomeOutlined as TodayIcon,
  PeopleAltOutlined as ContactsIcon,
  BusinessOutlined as CompaniesIcon,
  EventNoteOutlined as ActivitiesIcon,
  BarChartOutlined as ReportsIcon,
  SettingsOutlined as SettingsIcon,
  Logout as LogoutIcon,
  CloudUploadOutlined as UploadIcon,
  Search as SearchIcon,
  Add as AddIcon,
  PersonAddOutlined as AddContactIcon,
  DomainAddOutlined as AddCompanyIcon,
  PostAddOutlined as AddDealIcon,
  AddTaskOutlined as AddTaskIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../core/auth/AuthContext';
import { brandColors } from '../../core/theme/theme';
import { BulkImportDialog } from '../components/BulkImportDialog';
import { NotificationsBell } from '../components/NotificationsBell';
import { AussieChatWidget } from '../components/AussieChatWidget';
import { GlobalSearchDialog } from '../components/GlobalSearchDialog';

const SLIM_RAIL_WIDTH = 74;
const APP_BAR_HEIGHT = 50;

const NAV_ITEMS = [
  { label: 'Today', path: '/', icon: <TodayIcon sx={{ fontSize: 21 }} /> },
  { label: 'Pipelines', path: '/deals', icon: <PipelinesIcon sx={{ fontSize: 21 }} /> },
  { label: 'Contacts', path: '/contacts', icon: <ContactsIcon sx={{ fontSize: 21 }} /> },
  { label: 'Companies', path: '/companies', icon: <CompaniesIcon sx={{ fontSize: 21 }} /> },
  { label: 'Activities', path: '/activities', icon: <ActivitiesIcon sx={{ fontSize: 21 }} /> },
  { label: 'Reports', path: '/reports', icon: <ReportsIcon sx={{ fontSize: 21 }} /> },
];

export const AppLayout: React.FC = () => {
  const { user, workspace, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [quickAddAnchor, setQuickAddAnchor] = useState<null | HTMLElement>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut for Bigin Command Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)
    ) || (location.pathname.startsWith('/settings') ? { label: 'Settings' } : { label: 'Workspace' });

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleCloseUserMenu();
    logout();
    navigate('/login');
  };

  const handleQuickCreate = (path: string) => {
    setQuickAddAnchor(null);
    navigate(`${path}?quickAdd=1`);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F8FAFC' }}>
      {/* Bigin-Style Left Primary Navigation Rail (Desktop & Tablet >= 768px) */}
      <Drawer
        variant="permanent"
        anchor="left"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: SLIM_RAIL_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: SLIM_RAIL_WIDTH,
            boxSizing: 'border-box',
            borderRight: '1px solid #E2E8F0',
            background: 'linear-gradient(180deg, #EFF6FF 0%, #F8FAFC 55%, #FDF2F8 100%)',
            color: brandColors.midnight,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1.25,
            zIndex: 1200,
          },
        }}
      >
        {/* Top: Brand Logo & Module Rail */}
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Tooltip title={`${workspace?.name || 'CRM'} • Home`} placement="right" arrow>
            <Box
              onClick={() => navigate('/')}
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2.5,
                background: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 58%, #F472B6 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '1.05rem',
                fontFamily: '"Inter", sans-serif',
                cursor: 'pointer',
                mb: 1.25,
                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.28)',
                transition: 'transform 0.15s ease',
                '&:hover': { transform: 'scale(1.06)' },
              }}
            >
              {(workspace?.name?.[0] || 'B').toUpperCase()}
            </Box>
          </Tooltip>

          <Divider sx={{ width: '60%', borderColor: '#E2E8F0', mb: 1.1 }} />

          {/* Module Navigation Items */}
          <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }}>
            {NAV_ITEMS.map((item) => {
              const isSelected =
                item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
              return (
                <Tooltip key={item.label} title={item.label} placement="right" arrow>
                  <Box
                    onClick={() => navigate(item.path)}
                    sx={{
                      width: 60,
                      height: 50,
                      borderRadius: 2,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      position: 'relative',
                      color: isSelected ? '#FFFFFF' : '#475569',
                      background: isSelected
                        ? 'linear-gradient(135deg, #0284C7 0%, #38BDF8 68%, #F472B6 100%)'
                        : 'transparent',
                      boxShadow: isSelected ? '0 6px 14px rgba(2, 132, 199, 0.25)' : 'none',
                      transition: 'all 0.15s ease-in-out',
                      '&::before': isSelected
                        ? {
                            content: '""',
                            position: 'absolute',
                            left: -7,
                            top: '20%',
                            height: '60%',
                            width: 3.5,
                            borderRadius: '0 4px 4px 0',
                            bgcolor: brandColors.electricViolet,
                          }
                        : undefined,
                      '&:hover': {
                        background: isSelected
                          ? 'linear-gradient(135deg, #0369A1 0%, #0284C7 68%, #EC4899 100%)'
                          : 'rgba(255, 255, 255, 0.85)',
                        color: isSelected ? '#FFFFFF' : brandColors.electricViolet,
                        boxShadow: isSelected
                          ? '0 6px 16px rgba(2, 132, 199, 0.3)'
                          : '0 2px 6px rgba(15, 23, 42, 0.06)',
                      },
                    }}
                  >
                    {item.icon}
                    <Typography
                      noWrap
                      sx={{
                        fontSize: '0.62rem',
                        fontWeight: isSelected ? 700 : 600,
                        mt: 0.3,
                        lineHeight: 1.1,
                        color: isSelected ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {item.label}
                    </Typography>
                  </Box>
                </Tooltip>
              );
            })}
          </Box>
        </Box>

        {/* Bottom: Quick Create, Settings & User Avatar */}
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          <Tooltip title="Quick Create (+)" placement="right" arrow>
            <IconButton
              size="small"
              onClick={(e) => setQuickAddAnchor(e.currentTarget)}
              sx={{
                width: 36,
                height: 36,
                background: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 68%, #F472B6 100%)',
                color: '#FFFFFF',
                boxShadow: '0 3px 10px rgba(2, 132, 199, 0.26)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #0369A1 0%, #0284C7 68%, #EC4899 100%)',
                  transform: 'scale(1.06)',
                },
              }}
            >
              <AddIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Workspace Settings" placement="right" arrow>
            <IconButton
              size="small"
              onClick={() => navigate('/settings')}
              sx={{
                color: location.pathname === '/settings' ? '#FFFFFF' : '#475569',
                bgcolor: location.pathname === '/settings' ? brandColors.electricViolet : '#FFFFFF',
                border: '1px solid #E2E8F0',
                width: 36,
                height: 36,
                '&:hover': {
                  bgcolor: location.pathname === '/settings' ? brandColors.royalIndigo : brandColors.tintMist,
                  color: location.pathname === '/settings' ? '#FFFFFF' : brandColors.electricViolet,
                },
              }}
            >
              <SettingsIcon sx={{ fontSize: 19 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title={`${user?.name || 'Admin'} (${user?.email || ''})`} placement="right" arrow>
            <IconButton onClick={handleOpenUserMenu} sx={{ p: 0.2 }}>
              <Badge
                overlap="circular"
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                variant="dot"
                sx={{
                  '& .MuiBadge-badge': {
                    bgcolor: '#22C55E',
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    border: '2px solid #FFFFFF',
                  },
                }}
              >
                <Avatar
                  sx={{
                    width: 34,
                    height: 34,
                    bgcolor: brandColors.midnight,
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.14)',
                    color: '#FFFFFF',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                  }}
                >
                  {user?.name?.[0]?.toUpperCase() || 'A'}
                </Avatar>
              </Badge>
            </IconButton>
          </Tooltip>
        </Box>
      </Drawer>

      {/* Top Global Header Bar (50px) */}
      <AppBar
        position="fixed"
        sx={{
          width: { xs: '100%', md: `calc(100% - ${SLIM_RAIL_WIDTH}px)` },
          ml: { xs: 0, md: `${SLIM_RAIL_WIDTH}px` },
          bgcolor: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(10px)',
          color: brandColors.midnight,
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          borderBottom: '1px solid #E2E8F0',
          height: APP_BAR_HEIGHT,
          justifyContent: 'center',
          zIndex: 1100,
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: `${APP_BAR_HEIGHT}px !important`, px: 2 }}>
          {/* Left: Workspace + Active Module Pill */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: brandColors.midnight, fontSize: '0.92rem' }}>
              {workspace?.name || 'Global Solutions'}
            </Typography>
            <Typography sx={{ color: '#CBD5E1', fontWeight: 400 }}>/</Typography>
            <Chip
              label={currentNav.label}
              size="small"
              sx={{
                height: 22,
                fontSize: '0.72rem',
                fontWeight: 700,
                bgcolor: brandColors.tintMist,
                color: brandColors.royalIndigo,
                border: `1px solid ${brandColors.pastelLilac}`,
              }}
            />
          </Box>

          {/* Center: Interactive Ctrl+K Global Search Trigger */}
          <Box
            onClick={() => setSearchOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setSearchOpen(true);
            }}
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              justifyContent: 'space-between',
              bgcolor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 2,
              px: 1.5,
              py: 0.45,
              width: 340,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': {
                borderColor: brandColors.electricViolet,
                bgcolor: '#FFFFFF',
                boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <SearchIcon sx={{ color: brandColors.electricViolet, fontSize: 17 }} />
              <Typography sx={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 500 }}>
                Search contacts, deals, companies...
              </Typography>
            </Box>
            <Chip
              label="Ctrl K"
              size="small"
              sx={{
                height: 18,
                fontSize: '0.6rem',
                bgcolor: brandColors.tintMist,
                color: brandColors.royalIndigo,
                fontWeight: 700,
                border: `1px solid ${brandColors.pastelLilac}`,
              }}
            />
          </Box>

          {/* Right Actions: Mobile Search, Quick Create, Import Data, Notifications, Mobile Profile */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
            <Tooltip title="Search (Ctrl+K)">
              <IconButton
                size="small"
                onClick={() => setSearchOpen(true)}
                sx={{ display: { xs: 'inline-flex', md: 'none' }, color: brandColors.electricViolet }}
              >
                <SearchIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 15 }} />}
              onClick={(e) => setQuickAddAnchor(e.currentTarget)}
              sx={{
                px: { xs: 1, sm: 1.3 },
                py: 0.35,
                minWidth: { xs: 34, sm: 'auto' },
                fontSize: '0.74rem',
                fontWeight: 700,
                borderRadius: 1.5,
                '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.5 } },
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Quick Add</Box>
            </Button>

            <Button
              variant="outlined"
              size="small"
              startIcon={<UploadIcon sx={{ fontSize: 15 }} />}
              onClick={() => setImportDialogOpen(true)}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                borderColor: brandColors.pastelLilac,
                color: brandColors.electricViolet,
                '&:hover': { borderColor: brandColors.electricViolet, bgcolor: brandColors.tintMist },
                px: 1.2,
                py: 0.35,
                fontSize: '0.74rem',
                fontWeight: 600,
                borderRadius: 1.5,
              }}
            >
              Import Data
            </Button>

            <NotificationsBell />

            {/* Mobile User Avatar Menu */}
            <IconButton onClick={handleOpenUserMenu} sx={{ p: 0.2, display: { xs: 'inline-flex', md: 'none' } }}>
              <Avatar
                sx={{
                  width: 30,
                  height: 30,
                  bgcolor: brandColors.midnight,
                  color: '#FFFFFF',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                {user?.name?.[0]?.toUpperCase() || 'A'}
              </Avatar>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Quick Create Dropdown Menu */}
      <Menu
        anchorEl={quickAddAnchor}
        open={Boolean(quickAddAnchor)}
        onClose={() => setQuickAddAnchor(null)}
        PaperProps={{
          sx: {
            borderRadius: 2,
            border: `1px solid ${brandColors.pastelLilac}`,
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
            minWidth: 190,
          },
        }}
      >
        <Typography variant="caption" sx={{ px: 2, py: 0.6, display: 'block', fontWeight: 700, color: '#64748B', fontSize: '0.68rem' }}>
          CREATE NEW RECORD
        </Typography>
        <MenuItem onClick={() => handleQuickCreate('/deals')} sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
          <ListItemIcon><AddDealIcon fontSize="small" sx={{ color: brandColors.electricViolet }} /></ListItemIcon>
          New Deal
        </MenuItem>
        <MenuItem onClick={() => handleQuickCreate('/contacts')} sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
          <ListItemIcon><AddContactIcon fontSize="small" sx={{ color: '#0EA5E9' }} /></ListItemIcon>
          New Contact
        </MenuItem>
        <MenuItem onClick={() => handleQuickCreate('/companies')} sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
          <ListItemIcon><AddCompanyIcon fontSize="small" sx={{ color: '#EC4899' }} /></ListItemIcon>
          New Company
        </MenuItem>
        <MenuItem onClick={() => handleQuickCreate('/activities')} sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
          <ListItemIcon><AddTaskIcon fontSize="small" sx={{ color: '#D97706' }} /></ListItemIcon>
          New Activity
        </MenuItem>
      </Menu>

      {/* User Dropdown Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleCloseUserMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'top' }}
        PaperProps={{
          sx: {
            borderRadius: 2,
            border: `1px solid ${brandColors.pastelLilac}`,
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.1)',
          },
        }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight}>
            {user?.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {user?.email}
          </Typography>
        </Box>
        <Divider sx={{ borderColor: '#E2E8F0' }} />
        <MenuItem
          onClick={() => {
            handleCloseUserMenu();
            navigate('/settings');
          }}
          sx={{ fontSize: '0.82rem' }}
        >
          <SettingsIcon fontSize="small" sx={{ mr: 1, color: brandColors.electricViolet }} /> Settings
        </MenuItem>
        <MenuItem onClick={handleLogout} sx={{ color: '#DC2626', fontSize: '0.82rem' }}>
          <LogoutIcon fontSize="small" sx={{ mr: 1 }} /> Logout
        </MenuItem>
      </Menu>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          background: 'linear-gradient(135deg, #E0F2FE 0%, #F8FAFC 48%, #FCE7F3 100%)',
          p: { xs: 1.2, sm: 1.8 },
          pb: { xs: 9, md: 1.8 },
          mt: `${APP_BAR_HEIGHT}px`,
          minHeight: `calc(100vh - ${APP_BAR_HEIGHT}px)`,
          width: { xs: '100%', md: `calc(100% - ${SLIM_RAIL_WIDTH}px)` },
          boxSizing: 'border-box',
          overflowX: 'hidden',
        }}
      >
        <Outlet />
      </Box>

      {/* Mobile Bottom Navigation (< 768px) */}
      <Paper
        elevation={8}
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1300,
          borderTop: '1px solid #E2E8F0',
          bgcolor: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <BottomNavigation
          showLabels
          value={
            NAV_ITEMS.slice(0, 5).find((item) =>
              item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)
            )?.path || '/'
          }
          onChange={(_, newPath) => navigate(newPath)}
          sx={{
            height: 58,
            bgcolor: 'transparent',
            '& .MuiBottomNavigationAction-root': {
              minWidth: 0,
              px: 0.5,
              color: '#64748B',
              '&.Mui-selected': {
                color: brandColors.electricViolet,
              },
            },
            '& .MuiBottomNavigationAction-label': {
              fontSize: '0.64rem',
              fontWeight: 700,
            },
          }}
        >
          {NAV_ITEMS.slice(0, 5).map((item) => (
            <BottomNavigationAction key={item.path} label={item.label} value={item.path} icon={item.icon} />
          ))}
        </BottomNavigation>
      </Paper>

      {/* Interactive Ctrl+K Global Search */}
      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Global Bulk Import Dialog */}
      <BulkImportDialog open={importDialogOpen} onClose={() => setImportDialogOpen(false)} />

      {/* Aussie AI Assistant */}
      <AussieChatWidget />
    </Box>
  );
};
