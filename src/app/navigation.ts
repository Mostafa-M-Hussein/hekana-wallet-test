import type { IconName } from '../ui/Icon';

export type NavigationModuleId =
  | 'finance'
  | 'shipping'
  | 'marketing'
  | 'onlineStore'
  | 'analytics'
  | 'fulfillment'
  | 'settings';

export type NavigationContextId = 'main' | NavigationModuleId;

export interface NavigationItem {
  path: string;
  labelKey: string;
  icon: IconName;
}

export interface NavigationModule {
  id: NavigationModuleId;
  labelKey: string;
  icon: IconName;
  basePath: string;
  defaultPath: string;
  enabled: boolean;
  items: NavigationItem[];
}

const financeItems: NavigationItem[] = [
  { path: '/finance', labelKey: 'nav.overview', icon: 'wallet' },
  { path: '/finance/transactions', labelKey: 'nav.transactions', icon: 'transactions' },
  { path: '/finance/settlements', labelKey: 'nav.settlements', icon: 'settlements' },
  { path: '/finance/transfers', labelKey: 'nav.transfers', icon: 'transfer' },
  { path: '/finance/invoices', labelKey: 'nav.invoices', icon: 'invoices' },
  { path: '/finance/settings', labelKey: 'nav.settings', icon: 'settings' },
];

export const navigationModules: Record<NavigationModuleId, NavigationModule> = {
  finance: {
    id: 'finance',
    labelKey: 'common.finance',
    icon: 'wallet',
    basePath: '/finance',
    defaultPath: '/finance',
    enabled: true,
    items: financeItems,
  },
  shipping: {
    id: 'shipping',
    labelKey: 'nav.shipping',
    icon: 'truck',
    basePath: '/shipping',
    defaultPath: '/shipping',
    enabled: false,
    items: [],
  },
  marketing: {
    id: 'marketing',
    labelKey: 'nav.marketing',
    icon: 'receipt',
    basePath: '/marketing',
    defaultPath: '/marketing',
    enabled: false,
    items: [],
  },
  onlineStore: {
    id: 'onlineStore',
    labelKey: 'nav.onlineStore',
    icon: 'wallet',
    basePath: '/online-store',
    defaultPath: '/online-store',
    enabled: false,
    items: [],
  },
  analytics: {
    id: 'analytics',
    labelKey: 'nav.analytics',
    icon: 'transactions',
    basePath: '/analytics',
    defaultPath: '/analytics',
    enabled: false,
    items: [],
  },
  fulfillment: {
    id: 'fulfillment',
    labelKey: 'nav.fulfillment',
    icon: 'settlements',
    basePath: '/fulfillment',
    defaultPath: '/fulfillment',
    enabled: false,
    items: [],
  },
  settings: {
    id: 'settings',
    labelKey: 'nav.settingsModule',
    icon: 'settings',
    basePath: '/settings',
    defaultPath: '/settings',
    enabled: false,
    items: [],
  },
};

export const mainNavigation = (Object.values(navigationModules) as NavigationModule[]).filter(
  (module) => module.enabled,
);

export function getNavigationContext(path: string): NavigationContextId {
  const module = (Object.values(navigationModules) as NavigationModule[]).find(
    (candidate) => path === candidate.basePath || path.startsWith(`${candidate.basePath}/`),
  );
  return module?.id ?? 'main';
}

export function getNavigationModule(context: NavigationContextId): NavigationModule | null {
  return context === 'main' ? null : navigationModules[context];
}

export function isNavigationItemActive(path: string, itemPath: string, items?: NavigationItem[]): boolean {
  if (!items) return path === itemPath || path.startsWith(`${itemPath}/`);
  const active = items
    .filter((item) => path === item.path || path.startsWith(`${item.path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0];
  return active?.path === itemPath;
}

const memoryKey = (moduleId: NavigationModuleId) => `hekana:last-navigation:${moduleId}`;

export function getRememberedPath(module: NavigationModule): string {
  if (typeof window === 'undefined') return module.defaultPath;
  const remembered = window.localStorage.getItem(memoryKey(module.id));
  return remembered && (remembered === module.basePath || remembered.startsWith(`${module.basePath}/`))
    ? remembered
    : module.defaultPath;
}

export function rememberPath(module: NavigationModule, path: string): void {
  if (typeof window === 'undefined') return;
  if (path === module.basePath || path.startsWith(`${module.basePath}/`)) {
    window.localStorage.setItem(memoryKey(module.id), path);
  }
}
