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
  FilterListOutlined as SegmentsIcon,
  SettingsOutlined as SettingsIcon,
  Add as AddIcon,
  NotificationsNoneOutlined as NotificationsIcon,
  Logout as LogoutIcon,
  CloudUploadOutlined as UploadIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../core/auth/AuthContext';
import { brandColors } from '../../core/theme/theme';
import { BulkImportDialog } from '../components/BulkImportDialog';

// Bigin-style slim rail width and compact topbar
const SLIM_RAIL_WIDTH = 76;
const APP_BAR_HEIGHT = 48;

const NAV_ITEMS = [
  { label: 'Pipelines', path: '/deals', icon: <PipelinesIcon sx={{ fontSize: 20 }} /> },
  { label: 'Today', path: '/', icon: <TodayIcon sx={{ fontSize: 20 }} /> },
  { label: 'Contacts', path: '/contacts', icon: <ContactsIcon sx={{ fontSize: 20 }} /> },
  { label: 'Companies', path: '/companies', icon: <CompaniesIcon sx={{ fontSize: 20 }} /> },
  { label: 'Activities', path: '/activities', icon: <ActivitiesIcon sx={{ fontSize: 20 }} /> },
  { label: 'Reports', path: '/reports', icon: <ReportsIcon sx={{ fontSize: 20 }} /> },
  { label: 'Segments', path: '/segments', icon: <SegmentsIcon sx={{ fontSize: 20 }} /> },
];

export const AppLayout: React.FC = () => {
  const { user, workspace, role, logout } = useAuth();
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
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#FAF8FD' }}>
      {/* Bigin-Style Slim Left Navigation Rail (64px) */}
      <Drawer
        variant="permanent"
        anchor="left"
        sx={{
          width: SLIM_RAIL_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: SLIM_RAIL_WIDTH,
            boxSizing: 'border-box',
            borderRight: 'none',
            bgcolor: brandColors.midnight,
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1,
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
              width: 38,
              height: 38,
              borderRadius: 2,
              bgcolor: brandColors.electricViolet,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '1.05rem',
              fontFamily: '"Poppins", sans-serif',
              cursor: 'pointer',
              mb: 1.5,
              transition: 'transform 0.15s ease',
              '&:hover': { transform: 'scale(1.05)' },
            }}
          >
            S
          </Box>

          <Divider sx={{ width: '70%', borderColor: 'rgba(209, 184, 255, 0.15)', mb: 1 }} />

          {/* Nav Icons */}
          <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.8 }}>
            {NAV_ITEMS.map((item) => {
              const isSelected = location.pathname === item.path;
              return (
                <Tooltip key={item.label} title={item.label} placement="right" arrow>
                  <Box
                    onClick={() => navigate(item.path)}
                    sx={{
                      width: 64,
                      height: 52,
                      px: 0.5,
                      borderRadius: 1.5,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      position: 'relative',
                      color: isSelected ? '#FFFFFF' : brandColors.pastelLilac,
                      bgcolor: isSelected ? brandColors.royalIndigo : 'transparent',
                      border: isSelected ? `1px solid ${brandColors.electricViolet}` : '1px solid transparent',
                      transition: 'all 0.15s ease-in-out',
                      '&:hover': {
                        bgcolor: isSelected ? brandColors.royalIndigo : 'rgba(255, 255, 255, 0.08)',
                        color: '#FFFFFF',
                      },
                    }}
                  >
                    {/* Active Accent Bar */}
                    {isSelected && (
                      <Box
                        sx={{
                          position: 'absolute',
                          left: -6,
                          top: 10,
                          bottom: 10,
                          width: 3.5,
                          borderRadius: '0 4px 4px 0',
                          bgcolor: brandColors.lavender,
                        }}
                      />
                    )}
                    {item.icon}
                    <Typography
                      noWrap
                      sx={{
                        fontSize: '0.64rem',
                        fontWeight: isSelected ? 700 : 500,
                        mt: 0.4,
                        lineHeight: 1.1,
                        maxWidth: '100%',
                        color: isSelected ? '#FFFFFF' : 'rgba(209, 184, 255, 0.85)',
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
                color: location.pathname === '/settings' ? '#FFFFFF' : brandColors.pastelLilac,
                bgcolor: location.pathname === '/settings' ? brandColors.royalIndigo : 'transparent',
                p: 0.8,
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)', color: '#FFFFFF' },
              }}
            >
              <SettingsIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>

          <IconButton onClick={handleOpenUserMenu} sx={{ p: 0.3 }}>
            <Avatar
              sx={{
                width: 32,
                height: 32,
                bgcolor: brandColors.electricViolet,
                border: `1.5px solid ${brandColors.lavender}`,
                color: '#FFFFFF',
                fontSize: '0.8rem',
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
          bgcolor: '#FFFFFF',
          color: brandColors.midnight,
          boxShadow: '0 1px 2px rgba(11, 7, 32, 0.04)',
          borderBottom: '1px solid #E8DFF5',
          height: APP_BAR_HEIGHT,
          justifyContent: 'center',
          zIndex: 1100,
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: `${APP_BAR_HEIGHT}px !important`, px: 2 }}>
          {/* Left: Workspace name & active role badge */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: brandColors.midnight, fontSize: '0.9rem' }}>
              {workspace?.name || 'Global Solutions'}
            </Typography>
            {role && (
              <Chip
                label={role.replace('_', ' ').toUpperCase()}
                size="small"
                sx={{
                  bgcolor: brandColors.tintMist,
                  color: brandColors.electricViolet,
                  border: `1px solid ${brandColors.pastelLilac}`,
                  height: 18,
                  fontSize: '0.62rem',
                  fontWeight: 700,
                }}
              />
            )}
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

          {/* Right Actions: Import Data, Quick Add, Notifications, Avatar */}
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

            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 15 }} />}
              onClick={() => navigate('/deals')}
              sx={{
                bgcolor: brandColors.electricViolet,
                color: '#FFFFFF',
                '&:hover': { bgcolor: brandColors.royalIndigo },
                px: 1.4,
                py: 0.3,
                fontSize: '0.72rem',
                fontWeight: 700,
                borderRadius: 1.5,
                textTransform: 'none',
              }}
            >
              + Quick Add
            </Button>

            <Tooltip title="Notifications">
              <IconButton
                size="small"
                sx={{
                  border: '1px solid #E8DFF5',
                  bgcolor: '#FAF8FD',
                  p: 0.5,
                  color: brandColors.royalIndigo,
                }}
              >
                <NotificationsIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>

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
          bgcolor: '#FAF8FD',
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
    </Box>
  );
};
