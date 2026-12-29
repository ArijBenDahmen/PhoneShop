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
  Ellipsis,
} from 'lucide-react'

export const mainNavItems = [
  { to: '/', key: 'home', icon: LayoutDashboard, end: true },
  { to: '/pos', key: 'sell', icon: ScanLine },
  { to: '/products', key: 'products', icon: Package },
  { to: '/repairs', key: 'repairs', icon: Wrench },
  { to: '/more', key: 'more', icon: Ellipsis },
]

export const moreNavItems = [
  { to: '/stock', key: 'stock', icon: Warehouse },
  { to: '/sales', key: 'sales', icon: ShoppingCart },
  { to: '/clients', key: 'clients', icon: Users },
  { to: '/suppliers', key: 'suppliers', icon: Truck, ownerOnly: true },
  { to: '/purchases', key: 'purchases', icon: ShoppingBag, ownerOnly: true },
  { to: '/expenses', key: 'expenses', icon: Wallet, ownerOnly: true },
  { to: '/reports', key: 'reports', icon: BarChart3, ownerOnly: true },
  { to: '/settings', key: 'settings', icon: Settings },
]

export function visibleMoreItems(user) {
  const owner = user?.role === 'owner' || user?.role === 'admin'
  return moreNavItems.filter((item) => !item.ownerOnly || owner)
}

export function isMorePath(pathname) {
  return moreNavItems.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
}

export const pageTitleKeys = {
  '/': 'nav.home',
  '/more': 'nav.more',
  '/products': 'pages.products.title',
  '/stock': 'pages.stock.title',
  '/pos': 'nav.sell',
  '/sales': 'pages.sales.title',
  '/repairs': 'pages.repairs.title',
  '/clients': 'pages.clients.title',
  '/suppliers': 'pages.suppliers.title',
  '/purchases': 'pages.purchases.title',
  '/expenses': 'pages.expenses.title',
  '/reports': 'pages.reports.title',
  '/settings': 'pages.settings.title',
}
