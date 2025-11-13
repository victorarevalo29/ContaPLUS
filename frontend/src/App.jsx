import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import RequireRole from './components/RequireRole.jsx';
import AppLayout from './components/layout/AppLayout.jsx';

const IndexPage = lazy(() => import('./pages/Index.jsx'));
const LoginPage = lazy(() => import('./pages/auth/Login.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/Register.jsx'));
const DashboardPage = lazy(() => import('./pages/Dashboard.jsx'));
const AdminUsersPage = lazy(() => import('./pages/admin/Users.jsx'));
const AdminActivityPage = lazy(() => import('./pages/admin/Activity.jsx'));
const InventoryPage = lazy(() => import('./pages/inventory/Inventory.jsx'));
const AccountsPage = lazy(() => import('./pages/accounts/Accounts.jsx'));
const JournalPage = lazy(() => import('./pages/journal/Journal.jsx'));
const PurchasesPage = lazy(() => import('./pages/purchases/Purchases.jsx'));
const SalesPage = lazy(() => import('./pages/sales/Sales.jsx'));
const SuppliersPage = lazy(() => import('./pages/suppliers/Suppliers.jsx'));
const ReportsPage = lazy(() => import('./pages/reports/Reports.jsx'));
const SettingsPage = lazy(() => import('./pages/settings/Settings.jsx'));
const ManualPage = lazy(() => import('./pages/manual/Manual.jsx'));

const App = () => {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center text-slate-200">Cargando…</div>}>
      <Routes>
        <Route path="/" element={<IndexPage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route
          element={(
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          )}
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route
            path="/admin/users"
            element={(
              <RequireRole roles={['Administrador', 'SuperAdmin']}>
                <AdminUsersPage />
              </RequireRole>
            )}
          />
          <Route
            path="/admin/activity"
            element={(
              <RequireRole roles={['Administrador', 'SuperAdmin']}>
                <AdminActivityPage />
              </RequireRole>
            )}
          />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route
            path="/settings"
            element={(
              <RequireRole roles={['Administrador', 'SuperAdmin']}>
                <SettingsPage />
              </RequireRole>
            )}
          />
          <Route path="/manual" element={<ManualPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default App;
