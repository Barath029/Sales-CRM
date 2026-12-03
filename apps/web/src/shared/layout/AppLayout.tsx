import React, { useState } from 'react';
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
  InputBase,
} from '@mui/material';
import {
  ViewKanbanOutlined as PipelinesIcon,
  DashboardOutlined as TodayIcon,
  PeopleAltOutlined as ContactsIcon,
  BusinessOutlined as CompaniesIcon,
  EventNoteOutlined as ActivitiesIcon,
  BarChartOutlined as ReportsIcon,
  SettingsOutlined as SettingsIcon,
  Logout as LogoutIcon,
  CloudUploadOutlined as UploadIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../core/auth/AuthContext';
import { brandColors } from '../../core/theme/theme';
import { BulkImportDialog } from '../components/BulkImportDialog';
import { NotificationsBell } from '../components/NotificationsBell';
import { AussieChatWidget } from '../components/AussieChatWidget';

// Slim rail width and compact topbar
const SLIM_RAIL_WIDTH = 86;
const APP_BAR_HEIGHT = 48;

const NAV_ITEMS = [
  { label: 'Today', path: '/', icon: <TodayIcon sx={{ fontSize: 20 }} /> },
  { label: 'Pipelines', path: '/deals', icon: <PipelinesIcon sx={{ fontSize: 20 }} /> },
  { label: 'Contacts', path: '/contacts', icon: <ContactsIcon sx={{ fontSize: 20 }} /> },
  { label: 'Companies', path: '/companies', icon: <CompaniesIcon sx={{ fontSize: 20 }} /> },
  { label: 'Activities', path: '/activities', icon: <ActivitiesIcon sx={{ fontSize: 20 }} /> },
  { label: 'Reports', path: '/reports', icon: <ReportsIcon sx={{ fontSize: 20 }} /> },
];

export const AppLayout: React.FC = () => {
  const { user, workspace, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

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

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F8FAFC' }}>
      {/* Light-Slate Left Navigation Rail */}
      <Drawer
        variant="permanent"
        anchor="left"
        sx={{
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
        {/* Top: Logo & Nav items */}
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Brand Logo Icon */}
          <Box
            onClick={() => navigate('/')}
            sx={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 58%, #F472B6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '1.05rem',
              fontFamily: '"Inter", sans-serif',
              cursor: 'pointer',
              mb: 1.5,
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.28)',
              transition: 'transform 0.15s ease',
              '&:hover': { transform: 'scale(1.05)' },
            }}
          >
            S
          </Box>

          <Divider sx={{ width: '65%', borderColor: '#E2E8F0', mb: 1.2 }} />

          {/* Nav Icons */}
          <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.9 }}>
            {NAV_ITEMS.map((item) => {
              const isSelected = location.pathname === item.path;
              return (
                <Tooltip key={item.label} title={item.label} placement="right" arrow>
                  <Box
                    onClick={() => navigate(item.path)}
                    sx={{
                      width: 74,
                      height: 52,
                      px: 0.5,
                      borderRadius: 1.75,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      position: 'relative',
                      color: isSelected ? '#FFFFFF' : '#475569',
                      background: isSelected
                        ? 'linear-gradient(135deg, #0284C7 0%, #38BDF8 68%, #F472B6 100%)'
                        : '#FFFFFF',
                      border: isSelected ? '1px solid #38BDF8' : '1px solid #E2E8F0',
                      boxShadow: isSelected
                        ? '0 6px 16px rgba(2, 132, 199, 0.24)'
                        : '0 1px 3px rgba(15, 23, 42, 0.04)',
                      transition: 'all 0.15s ease-in-out',
                      '&:hover': {
                        background: isSelected
                          ? 'linear-gradient(135deg, #0369A1 0%, #0284C7 68%, #EC4899 100%)'
                          : 'linear-gradient(135deg, #F0F9FF 0%, #FDF2F8 100%)',
                        borderColor: isSelected ? '#0284C7' : '#F9A8D4',
                        color: isSelected ? '#FFFFFF' : brandColors.electricViolet,
                        transform: 'translateY(-1px)',
                      },
                    }}
                  >
                    {item.icon}
                    <Typography
                      noWrap
                      sx={{
                        fontSize: '0.64rem',
                        fontWeight: isSelected ? 700 : 600,
                        mt: 0.4,
                        lineHeight: 1.1,
                        maxWidth: '100%',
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

        {/* Bottom: Settings & User Avatar */}
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          <Tooltip title="Workspace Settings" placement="right" arrow>
            <IconButton
              size="small"
              onClick={() => navigate('/settings')}
              sx={{
                color: location.pathname === '/settings' ? '#FFFFFF' : '#475569',
                bgcolor: location.pathname === '/settings' ? brandColors.electricViolet : '#FFFFFF',
                border: '1px solid #E2E8F0',
                width: 38,
                height: 38,
                '&:hover': {
                  bgcolor: location.pathname === '/settings' ? brandColors.royalIndigo : '#E0F2FE',
                  color: location.pathname === '/settings' ? '#FFFFFF' : brandColors.electricViolet,
                },
              }}
            >
              <SettingsIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>

          <IconButton onClick={handleOpenUserMenu} sx={{ p: 0.3 }}>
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
          </IconButton>
        </Box>
      </Drawer>

      {/* Clean Top Bar (48px) */}
      <AppBar
        position="fixed"
        sx={{
          width: `calc(100% - ${SLIM_RAIL_WIDTH}px)`,
          ml: `${SLIM_RAIL_WIDTH}px`,
          bgcolor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(8px)',
          color: brandColors.midnight,
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          borderBottom: '1px solid #E2E8F0',
          height: APP_BAR_HEIGHT,
          justifyContent: 'center',
          zIndex: 1100,
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: `${APP_BAR_HEIGHT}px !important`, px: 2 }}>
          {/* Left: Workspace name */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: brandColors.midnight, fontSize: '0.9rem' }}>
              {workspace?.name || 'Global Solutions'}
            </Typography>
          </Box>

          {/* Center: Search Bar with Ctrl+K Hint (Bigin-style) */}
          <Box
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              bgcolor: '#F8F6FC',
              border: '1px solid #ECE4F7',
              borderRadius: 2,
              px: 1.5,
              py: 0.3,
              width: 320,
              transition: 'border-color 0.2s',
              '&:focus-within': {
                borderColor: brandColors.electricViolet,
                bgcolor: '#FFFFFF',
              },
            }}
          >
            <SearchIcon sx={{ color: brandColors.lavender, fontSize: 18, mr: 1 }} />
            <InputBase
              placeholder="Search contacts, deals, companies..."
              sx={{ fontSize: '0.78rem', width: '100%', color: brandColors.midnight }}
            />
            <Chip
              label="Ctrl K"
              size="small"
              sx={{
                height: 16,
                fontSize: '0.58rem',
                bgcolor: '#ECE4F7',
                color: brandColors.royalIndigo,
                fontWeight: 600,
              }}
            />
          </Box>

          {/* Right Actions: Import Data, Notifications, Avatar */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<UploadIcon sx={{ fontSize: 15 }} />}
              onClick={() => setImportDialogOpen(true)}
              sx={{
                borderColor: brandColors.pastelLilac,
                color: brandColors.electricViolet,
                '&:hover': { borderColor: brandColors.electricViolet, bgcolor: brandColors.tintMist },
                px: 1.2,
                py: 0.3,
                fontSize: '0.72rem',
                fontWeight: 600,
                borderRadius: 1.5,
                textTransform: 'none',
              }}
            >
              Import Data
            </Button>

            <NotificationsBell />

            {/* User Dropdown Menu */}
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleCloseUserMenu}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{
                sx: {
                  borderRadius: 2,
                  border: '1px solid #E8DFF5',
                  boxShadow: '0 4px 16px rgba(11, 7, 32, 0.08)',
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
              <Divider sx={{ borderColor: '#E8DFF5' }} />
              <MenuItem
                onClick={() => {
                  handleCloseUserMenu();
                  navigate('/settings');
                }}
                sx={{ fontSize: '0.82rem' }}
              >
                <SettingsIcon fontSize="small" sx={{ mr: 1, color: brandColors.lavender }} /> Settings
              </MenuItem>
              <MenuItem onClick={handleLogout} sx={{ color: '#dc2626', fontSize: '0.82rem' }}>
                <LogoutIcon fontSize="small" sx={{ mr: 1 }} /> Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Main Content Area (Optimized Screen Real Estate) */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          background: 'linear-gradient(135deg, #E0F2FE 0%, #F8FAFC 48%, #FCE7F3 100%)',
          p: 1.8,
          mt: `${APP_BAR_HEIGHT}px`,
          minHeight: `calc(100vh - ${APP_BAR_HEIGHT}px)`,
          width: `calc(100% - ${SLIM_RAIL_WIDTH}px)`,
          boxSizing: 'border-box',
          overflowX: 'hidden',
        }}
      >
        <Outlet />
      </Box>

      {/* Global Bulk Import Dialog */}
      <BulkImportDialog
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
      />

      {/* Aussie AI Assistant */}
      <AussieChatWidget />
    </Box>
  );
};
