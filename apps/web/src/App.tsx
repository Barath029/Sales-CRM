import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { TodayPage } from './pages/dashboard/TodayPage';
import { ContactsPage } from './pages/contacts/ContactsPage';
import { ContactDetailPage } from './pages/contacts/ContactDetailPage';
import { CompaniesPage } from './pages/companies/CompaniesPage';
import { CompanyDetailPage } from './pages/companies/CompanyDetailPage';
import { DealsPage } from './pages/deals/DealsPage';
import { TasksPage } from './pages/tasks/TasksPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { SegmentsPage } from './pages/segments/SegmentsPage';
import { WorkspaceSettingsPage } from './pages/settings/WorkspaceSettingsPage';
import { CircularProgress, Box } from '@mui/material';

export const App: React.FC = () => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={!token ? <LoginPage /> : <Navigate to="/" replace />} />
      <Route path="/register" element={!token ? <RegisterPage /> : <Navigate to="/" replace />} />

      {/* Protected App Routes */}
      <Route element={token ? <AppLayout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<TodayPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/contacts/:id" element={<ContactDetailPage />} />
        <Route path="/companies" element={<CompaniesPage />} />
        <Route path="/companies/:id" element={<CompanyDetailPage />} />
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/segments" element={<SegmentsPage />} />
        <Route path="/settings" element={<WorkspaceSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
