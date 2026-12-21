<script setup>
import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  ExternalLink,
  FlaskConical,
  HeartHandshake,
  Images,
  LayoutDashboard,
  PanelsTopLeft,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Network,
  Package,
  PackageCheck,
  PawPrint,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldUser,
  Ticket,
  Trash2,
  Truck,
  Users,
  X,
} from '@lucide/vue'
defineProps({ name: { type: String, required: true } })
const icons = {
  overview: LayoutDashboard,
  orders: PackageCheck,
  shipments: Truck,
  customers: Users,
  accounts: ShieldUser,
  support: MessageSquare,
  products: Package,
  website: PanelsTopLeft,
  studio: Images,
  promos: Ticket,
  campaigns: HeartHandshake,
  notifications: Mail,
  reports: ChartNoAxesCombined,
  blueprint: Network,
  issues: ShieldAlert,
  brand: PawPrint,
  logout: LogOut,
  menu: Menu,
  external: ExternalLink,
  edit: Pencil,
  delete: Trash2,
  add: Plus,
  save: Save,
  refresh: RefreshCw,
  back: ArrowLeft,
  next: ArrowRight,
  plus: Plus,
  test: FlaskConical,
  close: X,
}
</script>
<template>
  <component
    :is="icons[name] || Package"
    :size="18"
    :stroke-width="1.6"
    aria-hidden="true"
    class="shrink-0"
  />
</template>
