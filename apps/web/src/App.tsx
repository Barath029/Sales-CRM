import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './core/auth/AuthContext';
import { AppLayout } from './shared/layout/AppLayout';
import { LoginPage } from './modules/auth/LoginPage';
import { RegisterPage } from './modules/auth/RegisterPage';
import { TodayPage } from './modules/dashboard/TodayPage';
import { ContactsPage } from './modules/contacts/ContactsPage';
import { ContactDetailPage } from './modules/contacts/ContactDetailPage';
import { CompaniesPage } from './modules/companies/CompaniesPage';
import { CompanyDetailPage } from './modules/companies/CompanyDetailPage';
import { DealsPage } from './modules/deals/DealsPage';
import { ActivitiesPage } from './modules/activities/ActivitiesPage';
import { ReportsPage } from './modules/reports/ReportsPage';
import { SegmentsPage } from './modules/segments/SegmentsPage';
import { WorkspaceSettingsPage } from './modules/settings/WorkspaceSettingsPage';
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
        <Route path="/activities" element={<ActivitiesPage />} />
        <Route path="/tasks" element={<Navigate to="/activities" replace />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/segments" element={<SegmentsPage />} />
        <Route path="/settings" element={<WorkspaceSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
