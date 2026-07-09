import { createBrowserRouter, Navigate } from 'react-router-dom';

import { MainLayout } from '@/shared/components/layout/MainLayout';

import { AuthLayout } from '@/shared/components/layout/AuthLayout';

import { ProtectedRoute } from './ProtectedRoute';

import { RoleGuard } from './RoleGuard';

import { RouteAccessGuard } from './RouteAccessGuard';

import { LoginPage } from '@/features/auth/pages/LoginPage';

import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';

import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';

import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';

import { FormsListPage } from '@/features/forms/pages/FormsListPage';

import { WordTemplateSubmitPage } from '@/features/forms/pages/WordTemplateSubmitPage';

import { ManualFormsListPage } from '@/features/forms/pages/ManualFormsListPage';

import { ManualFormsAdminPage } from '@/features/forms/pages/ManualFormsAdminPage';

import { ManualFormFillPage } from '@/features/forms/pages/ManualFormFillPage';

import { PendingApprovalsPage } from '@/features/workflows/pages/PendingApprovalsPage';

import { ProcessedApprovalsPage } from '@/features/workflows/pages/ProcessedApprovalsPage';

import { NotificationsPage } from '@/features/notifications/pages/NotificationsPage';

import { ReportsPage } from '@/features/reports/pages/ReportsPage';

import { UsersPage } from '@/features/users/pages/UsersPage';

import { SettingsPage } from '@/features/settings/pages/SettingsPage';

import { AccountSettingsPage } from '@/features/account/pages/AccountSettingsPage';

import { RequestsListPage } from '@/features/requests/pages/RequestsListPage';

import { AuditLogsPage } from '@/features/audit/pages/AuditLogsPage';

import { KhoaBoMonPage } from '@/features/organization/pages/KhoaBoMonPage';

import { LopSinhVienPage } from '@/features/organization/pages/LopSinhVienPage';

import { GiangVienPage } from '@/features/organization/pages/GiangVienPage';

import { QuyenPage } from '@/features/organization/pages/QuyenPage';

import { ROLES } from '@/shared/constants/roles';



const adminOnly = (element: React.ReactNode) => (

  <RoleGuard allowedRoles={[ROLES.ADMIN]}>{element}</RoleGuard>

);



const guarded = (path: string, element: React.ReactNode) => (

  <RouteAccessGuard path={path}>{element}</RouteAccessGuard>

);



export const router = createBrowserRouter([

  {

    path: '/',

    element: (

      <ProtectedRoute>

        <MainLayout />

      </ProtectedRoute>

    ),

    children: [

      { index: true, element: <Navigate to="/dashboard" replace /> },

      { path: 'dashboard', element: guarded('/dashboard', <DashboardPage />) },

      { path: 'forms', element: guarded('/forms', <FormsListPage />) },

      { path: 'forms/word/:id/submit', element: guarded('/forms', <WordTemplateSubmitPage />) },

      { path: 'forms/fill/:id', element: <Navigate to="/forms" replace /> },

      { path: 'manual-forms', element: guarded('/manual-forms', <ManualFormsListPage />) },

      { path: 'manual-forms/fill/:id', element: guarded('/manual-forms', <ManualFormFillPage />) },

      { path: 'manual-forms/admin', element: adminOnly(<ManualFormsAdminPage />) },

      {

        path: 'workflows/pending',

        element: guarded('/workflows/pending', <PendingApprovalsPage />),

      },

      {

        path: 'workflows/processed',

        element: guarded('/workflows/processed', <ProcessedApprovalsPage />),

      },

      { path: 'requests', element: guarded('/requests', <RequestsListPage />) },

      { path: 'notifications', element: guarded('/notifications', <NotificationsPage />) },

      { path: 'reports', element: guarded('/reports', <ReportsPage />) },

      { path: 'account', element: guarded('/account', <AccountSettingsPage />) },

      { path: 'users', element: adminOnly(<UsersPage />) },

      { path: 'organization/khoa-bo-mon', element: adminOnly(<KhoaBoMonPage />) },

      { path: 'organization/lop-sinh-vien', element: adminOnly(<LopSinhVienPage />) },

      { path: 'organization/giang-vien', element: adminOnly(<GiangVienPage />) },

      { path: 'organization/quyen', element: adminOnly(<QuyenPage />) },

      { path: 'audit-logs', element: adminOnly(<AuditLogsPage />) },

      { path: 'settings', element: adminOnly(<SettingsPage />) },

    ],

  },

  {

    path: '/auth',

    element: <AuthLayout />,

    children: [

      { path: 'login', element: <LoginPage /> },

      { path: 'forgot-password', element: <ForgotPasswordPage /> },

      { path: 'reset-password', element: <ResetPasswordPage /> },

    ],

  },

  { path: '*', element: <Navigate to="/dashboard" replace /> },

]);


