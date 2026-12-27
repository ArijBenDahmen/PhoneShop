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
  { to: '/suppliers', key: 'suppliers', icon: Truck, ownerOnly: true },
  { to: '/purchases', key: 'purchases', icon: ShoppingBag, ownerOnly: true },
  { to: '/expenses', key: 'expenses', icon: Wallet, ownerOnly: true },
  { to: '/reports', key: 'reports', icon: BarChart3, ownerOnly: true },
  { to: '/settings', key: 'settings', icon: Settings },
]

export function visibleNavItems(user) {
  const owner = user?.role === 'owner' || user?.role === 'admin'
  return navItems.filter((item) => !item.ownerOnly || owner)
}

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
