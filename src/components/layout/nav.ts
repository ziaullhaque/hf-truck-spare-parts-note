import { Building2, Car, LayoutDashboard, Package, Settings, Tags, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  labelBn: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/admin', label: 'Overview', labelBn: 'সারসংক্ষেপ', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', labelBn: 'পণ্য', icon: Package },
  { to: '/admin/companies', label: 'Companies', labelBn: 'কোম্পানি', icon: Building2 },
  { to: '/admin/categories', label: 'Categories', labelBn: 'ক্যাটাগরি', icon: Tags },
  { to: '/admin/vehicles', label: 'Vehicles', labelBn: 'গাড়ি', icon: Car },
  { to: '/admin/settings', label: 'Account', labelBn: 'অ্যাকাউন্ট', icon: Settings },
]
