import { useEffect, useState } from 'react';
import { LocaleProvider, useLocale } from './LocaleContext';
import { RouterProvider, useRouter, Link } from './router';
import { getRememberedPath, mainNavigation } from './navigation';
import { WalletProvider } from './WalletContext';
import { Sidebar, Topbar } from '../components/Shell';
import { OverviewPage } from '../views/OverviewPage';
import { TransactionsPage } from '../views/TransactionsPage';
import { SettlementsPage } from '../views/SettlementsPage';
import { UpcomingSettlementPage } from '../views/UpcomingSettlementPage';
import { SettlementDetailPage } from '../views/SettlementDetailPage';
import { TransfersPage } from '../views/TransfersPage';
import { InvoicesPage, SettingsPage } from '../views/DocumentsPages';
import { getSettlement } from '../lib/data';
import { Icon } from '../ui/Icon';

function NotFoundPage() {
  const { t } = useLocale();
  return (
    <div className="card card-pad" style={{ marginTop: 24 }}>
      <h1 className="page-title" style={{ marginBottom: 8 }}>
        404
      </h1>
      <p style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 16 }}>{t('st.detail.notFound')}</p>
      <Link to="/finance" className="btn btn-sm">
        {t('nav.overview')}
      </Link>
    </div>
  );
}

function ModuleHomePage() {
  const { t } = useLocale();
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('nav.mainMenu')}</h1>
          <p className="page-sub">{t('nav.mainMenuSubtitle')}</p>
        </div>
      </div>
      <section className="module-grid" aria-label={t('nav.mainMenu')}>
        {mainNavigation.map((module) => (
          <Link key={module.id} to={getRememberedPath(module)} className="card module-card">
            <span className="module-card-icon"><Icon name={module.icon} size={18} /></span>
            <span className="module-card-body">
              <span className="module-card-title">{t(module.labelKey)}</span>
              <span className="module-card-hint">{t('nav.openModule')}</span>
            </span>
            <Icon name="chevron" size={15} className="module-card-arrow" />
          </Link>
        ))}
      </section>
    </>
  );
}

function useRoute() {
  const { path } = useRouter();
  const { t } = useLocale();

  if (path === '/finance/transactions') {
    return { page: <TransactionsPage />, title: t('tx.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.transactions') },
    ] };
  }
  if (path === '/finance/settlements/upcoming') {
    return { page: <UpcomingSettlementPage />, title: t('upcoming.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.settlements'), to: '/finance/settlements' },
      { label: t('upcoming.crumb') },
    ] };
  }
  if (path === '/finance/settlements') {
    return { page: <SettlementsPage />, title: t('st.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.settlements') },
    ] };
  }
  const settlementMatch = path.match(/^\/finance\/settlements\/([^/]+)$/);
  if (settlementMatch) {
    const settlement = getSettlement(settlementMatch[1]);
    return {
      page: <SettlementDetailPage settlementId={settlementMatch[1]} />,
      title: settlement?.ref ?? t('st.title'),
      crumbs: [
        { label: t('common.finance') },
        { label: t('nav.settlements'), to: '/finance/settlements' },
        { label: settlement?.ref ?? t('st.title') },
      ],
    };
  }
  if (path === '/finance/transfers') {
    return { page: <TransfersPage />, title: t('tr.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.transfers') },
    ] };
  }
  if (path === '/finance/invoices') {
    return { page: <InvoicesPage />, title: t('inv.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.invoices') },
    ] };
  }
  if (path === '/finance/settings') {
    return { page: <SettingsPage />, title: t('set.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.settings') },
    ] };
  }
  if (path === '/') {
    return { page: <ModuleHomePage />, title: t('nav.mainMenu'), crumbs: [{ label: t('nav.mainMenu') }] };
  }
  if (path === '/finance') {
    return { page: <OverviewPage />, title: t('overview.title'), crumbs: [
      { label: t('common.finance') },
      { label: t('nav.overview') },
    ] };
  }
  return { page: <NotFoundPage />, title: '404', crumbs: [{ label: t('common.finance') }, { label: '404' }] };
}

function AppShell() {
  const { path } = useRouter();
  const { t, locale } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const route = useRoute();

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    document.title = `${route.title} · Hekana`;
  }, [route.title, locale]);

  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="main" id="main">
        <Topbar crumbs={route.crumbs} onMenu={() => setMenuOpen(true)} />
        <div className="page" key={path}>
          {route.page}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <RouterProvider>
        <WalletProvider>
          <AppShell />
        </WalletProvider>
      </RouterProvider>
    </LocaleProvider>
  );
}
