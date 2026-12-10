import {
  Briefcase,
  Compass,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  Map,
  MessagesSquare,
  PlusSquare,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface AppLauncherItem {
  title: string;
  href: string;
  icon: LucideIcon;
  subtitle?: string;
  badge?: 'Soon';
}

export const APP_LAUNCHER_ITEMS: AppLauncherItem[] = [
  {
    title: 'Explore',
    href: '/explore',
    icon: Compass,
  },
  {
    title: 'Community',
    href: '/community',
    icon: MessagesSquare,
    subtitle: 'Debug circuits & discuss Arduino, STM32, ESP32',
  },
  {
    title: 'Roadmaps',
    href: '/roadmaps',
    icon: Map,
  },
  {
    title: 'Project Ideas',
    href: '/ideas',
    icon: Lightbulb,
  },
  {
    title: 'Teams',
    href: '/teams',
    icon: Users,
  },
  {
    title: 'Mentors',
    href: '/mentors',
    icon: GraduationCap,
  },
  {
    title: 'Opportunities',
    href: '/opportunities',
    icon: Briefcase,
  },
  {
    title: 'Categories',
    href: '/categories',
    icon: FolderGit2,
  },
  {
    title: 'Submit',
    href: '/submit',
    icon: PlusSquare,
  },
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
];
