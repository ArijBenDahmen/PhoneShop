import { Route, Routes } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import AuthLayout from '../layouts/AuthLayout'
import SuperAdminLayout from '../layouts/SuperAdminLayout'
import ProtectedRoute, { OwnerRoute, StoreRoute, SuperAdminRoute } from './ProtectedRoute'
import LoginPage from '../features/auth/LoginPage'
import ChangePasswordPage from '../features/auth/ChangePasswordPage'
import SuperAdminDashboardPage from '../features/superadmin/SuperAdminDashboardPage'
import SuperAdminStoresPage from '../features/superadmin/SuperAdminStoresPage'
import DashboardPage from '../features/dashboard/DashboardPage'
import ProductsPage from '../features/products/ProductsPage'
import ProductDetailPage from '../features/products/ProductDetailPage'
import StockPage from '../features/stock/StockPage'
import PosPage from '../features/pos/PosPage'
import SalesPage from '../features/sales/SalesPage'
import SaleDetailPage from '../features/sales/SaleDetailPage'
import RepairsPage from '../features/repairs/RepairsPage'
import ClientsPage from '../features/clients/ClientsPage'
import ClientDetailPage from '../features/clients/ClientDetailPage'
import SuppliersPage from '../features/suppliers/SuppliersPage'
import PurchasesPage from '../features/purchases/PurchasesPage'
import ExpensesPage from '../features/expenses/ExpensesPage'
import ReportsPage from '../features/reports/ReportsPage'
import SettingsPage from '../features/settings/SettingsPage'
import MorePage from '../features/more/MorePage'
import NotFoundPage from '../features/shared/NotFoundPage'

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route element={<SuperAdminRoute />}>
          <Route element={<SuperAdminLayout />}>
            <Route path="/superadmin" element={<SuperAdminDashboardPage />} />
            <Route path="/superadmin/stores" element={<SuperAdminStoresPage />} />
          </Route>
        </Route>
        <Route element={<StoreRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/stock" element={<StockPage />} />
            <Route path="/pos" element={<PosPage />} />
            <Route path="/sales" element={<SalesPage />} />
            <Route path="/sales/:id" element={<SaleDetailPage />} />
            <Route path="/repairs" element={<RepairsPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/:id" element={<ClientDetailPage />} />
            <Route element={<OwnerRoute />}>
              <Route path="/suppliers" element={<SuppliersPage />} />
              <Route path="/purchases" element={<PurchasesPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Route>
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}
