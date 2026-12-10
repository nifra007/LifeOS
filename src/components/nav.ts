import {
  CalendarDaysIcon,
  CircleCheckBigIcon,
  CompassIcon,
  FlameIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  LineChartIcon,
  MoonStarIcon,
  QuoteIcon,
  RepeatIcon,
  SettingsIcon,
  SparklesIcon,
  TargetIcon,
  WandSparklesIcon,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  shortcut?: string;
}

export const NAV_SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboardIcon, shortcut: "G D" },
      { href: "/today", label: "Heute", icon: CircleCheckBigIcon, shortcut: "G T" },
      { href: "/calendar", label: "Kalender", icon: CalendarDaysIcon, shortcut: "G K" },
      { href: "/review", label: "Abend-Review", icon: MoonStarIcon, shortcut: "G R" },
      { href: "/import", label: "KI-Import", icon: WandSparklesIcon },
    ],
  },
  {
    title: "Planung",
    items: [
      { href: "/goals", label: "Ziele", icon: TargetIcon },
      { href: "/habits", label: "Gewohnheiten", icon: FlameIcon },
      { href: "/recurring", label: "Wiederholungen", icon: RepeatIcon },
    ],
  },
  {
    title: "Wissen",
    items: [
      { href: "/principles", label: "Prinzipien", icon: CompassIcon },
      { href: "/quotes", label: "Zitate", icon: QuoteIcon },
      { href: "/information", label: "Informationen", icon: LibraryIcon },
    ],
  },
  {
    title: "Auswertung",
    items: [
      { href: "/analytics", label: "Analytics", icon: LineChartIcon },
      { href: "/year", label: "Jahresrückblick", icon: SparklesIcon },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = { href: "/settings", label: "Einstellungen", icon: SettingsIcon };

export const MOBILE_TABS: NavItem[] = [
  NAV_SECTIONS[0].items[0],
  NAV_SECTIONS[0].items[1],
  NAV_SECTIONS[0].items[2],
  NAV_SECTIONS[0].items[3],
];
