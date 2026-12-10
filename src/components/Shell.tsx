import { useEffect, useRef } from 'react';
import { useLocale } from '../app/LocaleContext';
import { useRouter, Link } from '../app/router';
import {
  getNavigationContext,
  getNavigationModule,
  getRememberedPath,
  isNavigationItemActive,
  mainNavigation,
  rememberPath,
  type NavigationContextId,
} from '../app/navigation';
import { Icon } from '../ui/Icon';

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const { path } = useRouter();
  const context = getNavigationContext(path);
  const module = getNavigationModule(context);
  const previousContext = useRef<NavigationContextId>(context);
  const direction = context === 'main' ? 'back' : previousContext.current === 'main' ? 'forward' : 'forward';

  useEffect(() => {
    if (module) rememberPath(module, path);
    previousContext.current = context;
  }, [context, module, path]);

  const navigateToModule = (moduleId: (typeof mainNavigation)[number]) => getRememberedPath(moduleId);

  return (
    <>
      {open && <div className="scrim" style={{ zIndex: 94 }} onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? 'is-open' : ''}`} data-nav-direction={direction} aria-label={t('nav.mainMenu')}>
        <Link to="/finance" className="brand" onClick={onClose}>
          <span className="brand-mark">h</span>
          <span className="brand-name">hekana</span>
        </Link>

        <button type="button" className="merchant-chip">
          <span className="merchant-avatar">{t('merchant.name').charAt(0)}</span>
          <span className="merchant-meta">
            <span className="merchant-name">{t('merchant.name')}</span>
            <span className="merchant-sub">{t('merchant.sub')}</span>
          </span>
          <Icon name="chevron" size={13} style={{ opacity: 0.4, transform: 'rotate(90deg)' }} />
        </button>

        <div className="sidebar-nav-stage">
          <nav key={context} className="sidebar-context" aria-label={module ? t(module.labelKey) : t('nav.mainMenu')}>
            {module ? (
              <>
                <Link to="/" className="nav-back" onClick={onClose}>
                  <Icon name="arrow" size={14} />
                  <span>{t('nav.backToMain')}</span>
                </Link>
                <div className="nav-group-label">{t(module.id === 'finance' ? 'nav.financeGroup' : module.labelKey)}</div>
                <div className="nav">
                  {module.items.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={`nav-item ${isNavigationItemActive(path, item.path, module.items) ? 'is-active' : ''}`}
                      aria-current={isNavigationItemActive(path, item.path, module.items) ? 'page' : undefined}
                    >
                      <Icon name={item.icon} size={16} />
                      <span>{t(item.labelKey)}</span>
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="nav-group-label">{t('nav.mainMenu')}</div>
                <div className="nav">
                  {mainNavigation.map((entry) => (
                    <Link
                      key={entry.id}
                      to={navigateToModule(entry)}
                      onClick={onClose}
                      className="nav-item"
                    >
                      <Icon name={entry.icon} size={16} />
                      <span>{t(entry.labelKey)}</span>
                      <Icon name="chevron" size={13} className="nav-context-chevron" />
                    </Link>
                  ))}
                </div>
              </>
            )}
          </nav>
        </div>

        <div className="sidebar-foot">
          <div className="support-card">
            <b>{t('common.supportTitle')}</b>
            <span>{t('common.supportText')}</span>
            <a className="support-link" href="mailto:finance@hekana.example">
              {t('common.contactSupport')}
              <Icon name="arrowUpRight" size={11} />
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}

export function Topbar({
  crumbs,
  onMenu,
}: {
  crumbs: Array<{ label: string; to?: string }>;
  onMenu: () => void;
}) {
  const { t, locale, setLocale } = useLocale();
  const { navigate } = useRouter();

  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label={t('common.finance')}>
        <Icon name="menu" size={18} />
      </button>
      <div className="crumb" aria-label="breadcrumb">
        {crumbs.map((crumb, index) => (
          <span key={`${crumb.label}-${index}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            {index > 0 && <span className="crumb-sep">/</span>}
            {crumb.to && index !== crumbs.length - 1 ? (
              <button type="button" onClick={() => navigate(crumb.to!)} style={{ font: 'inherit', color: 'inherit' }}>
                {crumb.label}
              </button>
            ) : (
              <span className={index === crumbs.length - 1 ? 'crumb-current' : undefined}>{crumb.label}</span>
            )}
          </span>
        ))}
      </div>

      <div className="topbar-actions">
        <div className="lang-switch" role="group" aria-label="Language">
          <button
            type="button"
            className={locale === 'ar' ? 'is-active' : ''}
            onClick={() => setLocale('ar')}
            aria-pressed={locale === 'ar'}
          >
            AR
          </button>
          <button
            type="button"
            className={locale === 'en' ? 'is-active' : ''}
            onClick={() => setLocale('en')}
            aria-pressed={locale === 'en'}
          >
            EN
          </button>
        </div>
        <button type="button" className="icon-btn" aria-label={t('nav.financeGroup')}>
          <Icon name="bell" size={17} />
        </button>
        <div className="avatar-top">{locale === 'ar' ? 'ن' : 'N'}</div>
      </div>
    </header>
  );
}
