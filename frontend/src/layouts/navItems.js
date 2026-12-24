import {
  LayoutDashboard,
  Package,
  Warehouse,
  ScanLine,
  ShoppingCart,
  Wrench,
  Users,
  Truck,
  ShoppingBag,
  Wallet,
  BarChart3,
  Settings,
} from 'lucide-react'

export const navItems = [
  { to: '/', key: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', key: 'products', icon: Package },
  { to: '/stock', key: 'stock', icon: Warehouse },
  { to: '/pos', key: 'pos', icon: ScanLine },
  { to: '/sales', key: 'sales', icon: ShoppingCart },
  { to: '/repairs', key: 'repairs', icon: Wrench },
  { to: '/clients', key: 'clients', icon: Users },
  { to: '/suppliers', key: 'suppliers', icon: Truck },
  { to: '/purchases', key: 'purchases', icon: ShoppingBag },
  { to: '/expenses', key: 'expenses', icon: Wallet },
  { to: '/reports', key: 'reports', icon: BarChart3 },
  { to: '/settings', key: 'settings', icon: Settings },
]

export const pageTitleKeys = {
  '/': 'dashboard.title',
  '/products': 'pages.products.title',
  '/stock': 'pages.stock.title',
  '/pos': 'pages.pos.title',
  '/sales': 'pages.sales.title',
  '/repairs': 'pages.repairs.title',
  '/clients': 'pages.clients.title',
  '/suppliers': 'pages.suppliers.title',
  '/purchases': 'pages.purchases.title',
  '/expenses': 'pages.expenses.title',
  '/reports': 'pages.reports.title',
  '/settings': 'pages.settings.title',
}
