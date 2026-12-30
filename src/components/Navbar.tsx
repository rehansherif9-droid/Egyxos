import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Menu, X } from 'lucide-react';
import { PageRoute } from '../types/egyxos';
import { SUPPORTED_LANGUAGES, useLanguage } from '../i18n/LanguageContext';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenVisitorHub: () => void;
  savedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenVisitorHub,
  savedCount,
}) => {
  const { lang, setLang, t, currentLanguage } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  const navItems: { label: string; route: PageRoute; matchRoutes: PageRoute[] }[] = [
    { label: t.navHome, route: 'home', matchRoutes: ['home'] },
    {
      label: t.navLandmarks,
      route: 'landmarks',
      matchRoutes: ['landmarks', 'governorate', 'landmark-detail'],
    },
    { label: t.navArabic, route: 'arabic', matchRoutes: ['arabic'] },
    {
      label: t.navHieroglyphics,
      route: 'hieroglyphics',
      matchRoutes: ['hieroglyphics'],
    },
    { label: t.navFeedback, route: 'feedback', matchRoutes: ['feedback'] },
  ];

  useEffect(() => {
    if (!langOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [langOpen]);

  const handleNav = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="relative z-40 w-full">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-6 sm:px-10 md:px-14 py-5">
        {/* Zone 1: Single-line brand wordmark matching Reference 1–4 */}
       <button
         type="button"
         onClick={() => handleNav('home')}
         className="egyxos-focus flex items-center gap-2 font-display font-extrabold text-[1.65rem] sm:text-[1.95rem] tracking-[-0.025em] text-[#0a0a0a] whitespace-nowrap shrink-0 cursor-pointer leading-none"
         style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
       >
         <img
           src="/assets/favicon.png"
           alt="EGYXOS Logo"
           className="h-10 w-10 object-contain"
        />
        {t.brandName}
  </button>

        {/* Zone 2: Clean typographic single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-6 lg:gap-9"
          aria-label={t.brandName}
        >
          {navItems.map((item) => {
            const isActive = item.matchRoutes.includes(currentRoute);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`egyxos-focus font-display font-bold text-[1.02rem] lg:text-[1.12rem] whitespace-nowrap shrink-0 cursor-pointer transition-colors relative py-1 ${
                  isActive
                    ? 'text-[#0a0a0a] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2.5px] after:bg-[#0a0a0a] after:rounded-full'
                    : 'text-[#665f55] hover:text-[#0a0a0a]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher + Iconic black circle visitor hub button */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              aria-label={`${t.languageLabel}: ${currentLanguage.nativeName}`}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              className="egyxos-focus inline-flex items-center gap-1.5 rounded-full border-[2px] border-[#0a0a0a]/25 bg-[#f3ece0]/90 px-3 py-2 text-xs sm:text-sm font-display font-bold text-[#0a0a0a] hover:border-[#0a0a0a] hover:bg-[#ba965e]/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>{currentLanguage.shortLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  langOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {langOpen && (
              <div
                role="listbox"
                aria-label={t.languageLabel}
                className="egyxos-wall-light absolute end-0 mt-2 w-48 max-h-[70vh] overflow-y-auto rounded-2xl border-[2.5px] border-[#0a0a0a] p-1.5 shadow-[0_14px_34px_rgba(12,8,4,0.24)] z-50"
              >
                {SUPPORTED_LANGUAGES.map((opt) => {
                  const selected = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setLang(opt.code);
                        setLangOpen(false);
                      }}
                      className={`egyxos-focus w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0a0a0a] text-[#f3ece0]'
                          : 'text-[#0a0a0a] hover:bg-[#ba965e]/35'
                      }`}
                    >
                      <span
                        className="truncate"
                        style={
                          opt.code === 'ar'
                            ? { fontFamily: 'var(--font-arabic)' }
                            : undefined
                        }
                      >
                        {opt.nativeName}
                      </span>
                      <span className="flex items-center gap-1 shrink-0 text-[11px] opacity-80">
                        {selected ? <Check className="w-3.5 h-3.5" /> : opt.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenVisitorHub}
            aria-label={`${t.visitorGuideTitle} (${savedCount})`}
            className="egyxos-focus relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-[#0a0a0a] transition-transform hover:scale-105 cursor-pointer shrink-0"
          >
            <svg
              viewBox="0 0 48 48"
              className="h-full w-full"
              aria-hidden="true"
            >
              <circle cx="24" cy="24" r="24" fill="#0a0a0a" />
              <circle cx="24" cy="18.5" r="7.4" fill="#bc965d" />
              <path
                d="M11.2 40.2C12.9 32.8 18 28.6 24 28.6C30 28.6 35.1 32.8 36.8 40.2C33.4 43.2 28.9 45 24 45C19.1 45 14.6 43.2 11.2 40.2Z"
                fill="#bc965d"
              />
            </svg>
            {savedCount > 0 && (
              <span className="sr-only">{`${t.savedLandmarks}: ${savedCount}`}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={t.navHome}
            aria-expanded={mobileOpen}
            className="egyxos-focus flex md:hidden h-11 w-11 items-center justify-center rounded-full bg-[#0a0a0a]/10 text-[#0a0a0a] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation sheet */}
      {mobileOpen && (
        <nav
          className="md:hidden mx-6 mb-4 rounded-3xl border-[2.5px] border-[#0a0a0a] egyxos-wall-gold p-4 shadow-lg"
          aria-label={t.brandName}
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = item.matchRoutes.includes(currentRoute);
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`egyxos-focus text-start font-display font-bold text-lg px-4 py-3 rounded-2xl transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0a0a0a] text-[#f3ece0]'
                      : 'text-[#0a0a0a] hover:bg-[#0a0a0a]/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-[#0a0a0a]/20 flex flex-wrap gap-1.5">
            {SUPPORTED_LANGUAGES.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setLang(opt.code);
                  setMobileOpen(false);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  opt.code === lang
                    ? 'bg-[#0a0a0a] text-[#f3ece0]'
                    : 'bg-[#f3ece0]/85 text-[#0a0a0a]'
                }`}
              >
                {opt.nativeName}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};
