import {
    LayoutDashboard,
    Users,
    Building2,
    CalendarCheck,
    CalendarDays,
    ChartNoAxesCombined,
    Settings,
    ShieldCheck,
    FlaskConical
} from 'lucide-svelte';

export interface NavigationItem {
    label: string;
    href: string;
    icon: typeof LayoutDashboard;
}
export interface NavigationGroup{
  title: string;
  items: NavigationItem[];
}

export const workspaceNavigation: NavigationItem[] = [
    { label: 'Overview', href: '/', icon: LayoutDashboard },
    { label: 'Employees', href: '/employees', icon: Users },
    { label: 'Departments', href: '/departments', icon: Building2 },
    { label: 'Attendance', href: '/attendance', icon: CalendarCheck },
    { label: 'Leave requests', href: '/leave', icon: CalendarDays },
    { label: 'Coverage Lab', href: '/coverage', icon: FlaskConical },
    { label: 'Reports', href: '/reports', icon: ChartNoAxesCombined }
];

export const preferenceNavigation: NavigationItem[] = [
    { label: 'Accounts', href: '/accounts', icon: ShieldCheck },
    { label: 'Settings', href: '/settings', icon: Settings }
];
export const navGroup: NavigationGroup[] = [
  {title:'Workspace', items: workspaceNavigation},
  {title:'Preferences',items: preferenceNavigation}
];