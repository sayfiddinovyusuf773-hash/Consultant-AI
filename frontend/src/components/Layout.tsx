import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowUp,
  Bot,
  Building2,
  ChevronDown,
  Factory,
  FileText,
  Globe2,
  Landmark,
  Layers,
  LogIn,
  MapPin,
  Menu,
  MessageSquarePlus,
  Moon,
  ShieldCheck,
  Sun,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageCode } from '../types';
import { apiRequest } from '../services/api';

const LANGS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'uz', label: 'UZ' },
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, setLanguage, theme, toggleTheme, t, qrSource, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [investorMenuOpen, setInvestorMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    setMobileOpen(false);
    setInvestorMenuOpen(false);
    const sessionToken = sessionStorage.getItem('mirzaobod_session_token') || undefined;
    apiRequest('/analytics/track-visit', {
      method: 'POST',
      body: JSON.stringify({
        path: location.pathname,
        language,
        qr_source_slug: qrSource,
        session_token: sessionToken,
      }),
    }).catch(() => undefined);
  }, [location.pathname, language, qrSource]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 240);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const investorSubLinks = [
    { to: '/economy', label: t.subNavEconomy, icon: TrendingUp },
    { to: '/demography', label: t.subNavDemography, icon: Users },
    { to: '/zones', label: t.navZones, icon: MapPin },
    { to: '/enterprises', label: t.navEnterprises, icon: Factory },
    { to: '/strategy-2030', label: t.navStrategy2030, icon: Target },
    { to: '/land-plots', label: t.navLandMap, icon: MapPin },
    { to: '/buildings', label: t.navBuildings, icon: Building2 },
    { to: '/resources', label: t.navResources, icon: Layers },
    { to: '/incentives', label: t.navIncentives, icon: Landmark },
    { to: '/local-demand', label: t.navLocalDemand, icon: TrendingUp },
    { to: '/successful-projects', label: t.navSuccessful, icon: ShieldCheck },
    { to: '/ai-consultant', label: t.navAI, icon: Bot },
    { to: '/passport', label: t.navPassport, icon: FileText },
  ];

  const secondaryPills = [
    { to: '/economy', label: t.subNavEconomy },
    { to: '/demography', label: t.subNavDemography },
    { to: '/zones', label: t.subNavRegion },
    { to: '/sectors/logistics-transport', label: t.subNavLogistics },
    { to: '/strategy-2030', label: t.navStrategy2030 },
    { to: '/incentives', label: t.subNavClimate },
    { to: '/opportunities', label: t.subNavOffers },
    { to: '/enterprises', label: t.navEnterprises },
    { to: '/sectors/industry-manufacturing', label: t.subNavIndustry },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#060d1f] dark:text-slate-100 transition-colors duration-300">
      {/* 1. Primary Sticky Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 dark:border-cyan-400/15 bg-white/90 dark:bg-[#060d1f]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-blue-600 text-white shadow-neon">
                <Bot className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
                    CONSULTANT AI
                  </span>
                  <span className="hidden xl:inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    Mirzaobod
                  </span>
                </div>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hidden sm:block">
                  {t.brandTag}
                </p>
              </div>
            </Link>

            {/* Desktop Primary Navigation */}
            <nav className="hidden xl:flex items-center gap-1 text-[13px]">
              <NavLink
                to="/why-mirzaobod"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`
                }
              >
                {t.hNavWhy}
              </NavLink>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setInvestorMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition whitespace-nowrap"
                >
                  {t.hNavForInvestor}
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
                {investorMenuOpen && (
                  <div
                    onMouseLeave={() => setInvestorMenuOpen(false)}
                    className="absolute left-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#0b1630] p-2 shadow-premium border border-slate-200 dark:border-cyan-400/20 grid gap-1"
                  >
                    {investorSubLinks.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-white/5 transition"
                        >
                          <Icon className="h-4 w-4 text-emerald-600 dark:text-cyan-400" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <NavLink
                to="/opportunities"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`
                }
              >
                {t.hNavOffers}
              </NavLink>

              <NavLink
                to="/info/news"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`
                }
              >
                {t.hNavNews}
              </NavLink>

              <NavLink
                to="/info/events"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`
                }
              >
                {t.hNavEvents}
              </NavLink>

              <NavLink
                to="/sectors"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`
                }
              >
                {t.hNavSectors}
              </NavLink>

              <NavLink
                to="/info/about"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`
                }
              >
                {t.hNavAbout}
              </NavLink>
            </nav>

            {/* Right Utility Controls: Theme + Language + Kirish */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? t.themeLight : t.themeDark}
                aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
                className="rounded-xl border border-slate-200 dark:border-cyan-400/25 bg-white dark:bg-[#0b1630] p-2 text-slate-700 dark:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/10 transition"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <div className="flex items-center rounded-xl border border-slate-200 dark:border-cyan-400/25 bg-slate-100/80 dark:bg-[#0b1630] p-0.5">
                <Globe2 className="ml-2 mr-1 h-3.5 w-3.5 text-slate-500 dark:text-cyan-400 hidden sm:block" />
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code)}
                    className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                      language === l.code
                        ? 'bg-slate-900 text-white dark:bg-cyan-400 dark:text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 transition shadow-sm"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{user ? t.navAdmin : t.hLoginBtn}</span>
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="xl:hidden rounded-xl p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                aria-label="Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* 2. Secondary Horizontal Rounded Pill Navigation */}
        {!isAdminRoute && (
          <div className="border-t border-slate-200/70 dark:border-white/10 bg-slate-50/90 dark:bg-[#081229]/90">
            <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-2.5">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {secondaryPills.map((pill) => (
                  <NavLink
                    key={pill.to}
                    to={pill.to}
                    end={pill.to === '/'}
                    className={({ isActive }) =>
                      `shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition border ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-cyan-400/20 dark:text-cyan-300 dark:border-cyan-400/40 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 dark:bg-white/5 dark:text-slate-300 dark:border-white/10 dark:hover:border-cyan-400/40'
                      }`
                    }
                  >
                    {pill.label}
                  </NavLink>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#060d1f] px-4 py-4 space-y-1 max-h-[70vh] overflow-y-auto">
            <Link to="/why-mirzaobod" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5">{t.hNavWhy}</Link>
            <Link to="/opportunities" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5">{t.hNavOffers}</Link>
            <Link to="/sectors" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5">{t.hNavSectors}</Link>
            <Link to="/info/news" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5">{t.hNavNews}</Link>
            <Link to="/info/events" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5">{t.hNavEvents}</Link>
            <Link to="/info/about" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5">{t.hNavAbout}</Link>
            <div className="pt-2 border-t border-slate-200 dark:border-white/10">
              {investorSubLinks.map((item) => (
                <Link key={item.to} to={item.to} className="block rounded-xl px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {qrSource && (
        <div className="bg-forest-900 text-emerald-200 text-xs py-1.5 px-4 text-center border-b border-emerald-700/40">
          {t.qrBanner}: <span className="font-bold text-white">{qrSource}</span> • Mirzaobod
        </div>
      )}

      <main className="flex-1">{children}</main>

      {/* Bottom Floating Elements on all main pages */}
      {!isAdminRoute && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5">
          {showScrollTop && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              title={t.floatTopBtn}
              aria-label={t.floatTopBtn}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 dark:bg-[#0b1630]/95 text-slate-800 dark:text-cyan-300 border border-slate-200 dark:border-cyan-400/35 shadow-premium hover:scale-105 transition backdrop-blur"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-cyan-600 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-premium hover:scale-105 transition"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>{t.floatContactBtn}</span>
          </Link>
        </div>
      )}

      <footer className="bg-slate-950 dark:bg-[#030712] text-slate-300 border-t border-emerald-900/40 mt-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2.5 text-white font-bold text-lg">
                <Bot className="h-5 w-5 text-emerald-400" />
                CONSULTANT AI
              </div>
              <p className="mt-2 text-xs text-emerald-300/90 font-medium">{t.brandTag}</p>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">{t.footerDisclaimer}</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                {t.navDistrictGroup}
              </h4>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <Link to="/sectors" className="hover:text-white transition">{t.navSectors}</Link>
                <Link to="/opportunities" className="hover:text-white transition">{t.navOpportunities}</Link>
                <Link to="/land-plots" className="hover:text-white transition">{t.navLandMap}</Link>
                <Link to="/buildings" className="hover:text-white transition">{t.navBuildings}</Link>
                <Link to="/resources" className="hover:text-white transition">{t.navResources}</Link>
                <Link to="/incentives" className="hover:text-white transition">{t.navIncentives}</Link>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                {t.navToolsGroup}
              </h4>
              <div className="mt-3 space-y-2 text-xs">
                <div><Link to="/ai-consultant" className="hover:text-white transition">{t.navAI} (UZ / EN / RU)</Link></div>
                <div><Link to="/passport" className="hover:text-white transition">{t.navPassport}</Link></div>
                <div><Link to="/contact" className="hover:text-white transition">{t.navContact}</Link></div>
                <div><Link to="/admin" className="hover:text-white transition">{t.navAdmin}</Link></div>
              </div>
            </div>
          </div>
          <div className="mt-8 border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-[11px] text-slate-500">
            <span>© {new Date().getFullYear()} CONSULTANT AI — Mirzaobod</span>
            <span>OpenStreetMap GIS • Three.js 3D • PostgreSQL-Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
