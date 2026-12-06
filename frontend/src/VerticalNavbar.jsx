import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useTheme } from "./useTheme";

const navItems = [
  { label: "Explorer", to: "/", icon: "explore" },
  { label: "How to Use", to: "/how-to-use", icon: "menu_book" },
  { label: "About", to: "/about", icon: "info" },
];

export default function VerticalNavbar({
  quickRegions,
  activeRegion,
  onSelectRegion,
  onQuickExport,
}) {
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const isHome = location.pathname === "/";

  return (
    <header className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-gutter-md transition-colors duration-theme-switch">
      {/* Left: Brand + Live Telemetry Pill */}
      <div className="flex items-center gap-gutter-md flex-wrap">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <div className="w-9 h-9 rounded-md bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center text-light-primary dark:text-dark-primary shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 13.5C5.2 13.5 6.2 9.5 8.5 9.5C10.8 9.5 11.8 16.5 14 16.5C16.2 16.5 17.5 7 19.5 7C20.5 7 21 8.5 21 8.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M3 18.5C6 18.5 8 15.5 12 15.5C16 15.5 18 18.5 21 18.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.55"
              />
              <circle cx="19.5" cy="7" r="2" fill="currentColor" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface leading-tight">
              ClimatePulse India
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              20.5937° N, 78.9629° E · ASHMIT RANA
            </span>
          </div>
        </Link>

        <span
          role="status"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-live-green live-glow" aria-hidden="true" />
          <span>LIVE TELEMETRY</span>
        </span>
      </div>

      {/* Center: Route Navigation + Quick Region Pills */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <nav
          aria-label="Primary pages"
          className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline gap-0.5"
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md no-underline transition-colors duration-state-change ${
                  isActive
                    ? "bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {isHome && quickRegions && quickRegions.length > 0 && (
          <div
            role="tablist"
            aria-label="Quick city presets"
            className="hidden xl:inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline gap-0.5"
          >
            {quickRegions.map((region) => {
              const selected = activeRegion === region.label;
              return (
                <button
                  key={region.label}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => onSelectRegion(region)}
                  className={`px-2.5 py-1 rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    selected
                      ? "bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm"
                      : "bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`}
                >
                  {region.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Action + Animated Pill Theme Toggle */}
      <div className="flex items-center gap-gutter-sm">
        {isHome && onQuickExport && (
          <button
            type="button"
            onClick={onQuickExport}
            className="inline-flex items-center justify-center gap-gutter-sm px-3.5 py-2 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-md transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              download
            </span>
            <span>Export / Data</span>
          </button>
        )}

        <button
          id="theme-toggle"
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle Light and Dark theme"
          onClick={toggleTheme}
          className="relative inline-flex items-center justify-between w-[68px] h-9 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline transition-colors duration-theme-switch cursor-pointer"
        >
          <span
            className="absolute left-1 w-7 h-7 rounded-full bg-light-surface dark:bg-dark-surface shadow-sm transition-transform duration-theme-switch"
            style={{ transform: isDark ? "translateX(30px)" : "translateX(0px)" }}
          />
          <span className="relative z-10 w-7 h-7 flex items-center justify-center text-solar-amber dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              light_mode
            </span>
          </span>
          <span className="relative z-10 w-7 h-7 flex items-center justify-center text-light-on-surface-variant dark:text-luminous-aqua">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              dark_mode
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}
