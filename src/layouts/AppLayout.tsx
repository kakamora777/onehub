import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import type { FormEvent, ReactNode, RefObject } from "react";
import { navGroups, pageIcons } from "../config/navigation";
import type { AppPage, Profile, Role, Theme } from "../types";
import { getInitials } from "../utils/format";

export function AppLayout({
  page,
  profile,
  activeRole,
  authUserEmail,
  isAuthenticated,
  theme,
  onToggleTheme,
  mobileNav,
  setMobileNav,
  profileMenu,
  setProfileMenu,
  query,
  setQuery,
  onSearchSubmit,
  onNavigate,
  onSignOut,
  onNotify,
  storageError,
  authStatusError,
  toast,
  uploadRef,
  onFileUpload,
  children,
}: {
  page: AppPage;
  profile: Profile;
  activeRole: Role;
  authUserEmail: string | null;
  isAuthenticated: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  mobileNav: boolean;
  setMobileNav: (open: boolean) => void;
  profileMenu: boolean;
  setProfileMenu: (open: boolean | ((current: boolean) => boolean)) => void;
  query: string;
  setQuery: (value: string) => void;
  onSearchSubmit: (event?: FormEvent) => void;
  onNavigate: (nextPage: AppPage) => void;
  onSignOut: () => void;
  onNotify: (message: string) => void;
  storageError: boolean;
  authStatusError: string;
  toast: string;
  uploadRef: RefObject<HTMLInputElement>;
  onFileUpload: (event: FormEvent<HTMLInputElement>) => void;
  children: ReactNode;
}) {
  return (
    <div className="app-shell" data-theme={theme}>
      {mobileNav && (
        <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNav(false)} />
      )}
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><span>o</span></div>
          <div>
            <div className="brand-name">onehub<span>.</span></div>
            <div className="brand-sub">CONNECTED SERVICES</div>
          </div>
          <button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileNav(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-groups" aria-label="Main navigation">
          {navGroups.map((group, index) => (
            <div className="nav-group" key={index}>
              {group.map((label) => {
                const IconComponent = pageIcons[label];
                return (
                  <button
                    key={label}
                    className={`nav-item ${page === label ? "nav-active" : ""} ${label === "OneSafe Emergency" ? "nav-emergency" : ""}`}
                    onClick={() => onNavigate(label)}
                  >
                    <IconComponent size={18} strokeWidth={1.8} />
                    <span>
                      {label === "OneSafe Emergency"
                        ? "OneSafe (112)"
                        : label === "AI Assistant"
                          ? "AION Assistant"
                          : label}
                    </span>
                    {label === "Notifications" && <span className="nav-count">2</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="help-card help-card-button" type="button" onClick={() => onNavigate("OneSafe Emergency")}>
            <div className="help-icon"><CircleHelp size={17} /></div>
            <div><strong>Need urgent help?</strong><span>Open OneSafe directory</span></div>
            <ChevronRight size={16} className="help-arrow" />
          </button>
          <button className="sidebar-profile" onClick={() => onNavigate("Settings")}>
            <div className="avatar">{getInitials(profile.name)}</div>
            <div className="profile-brief">
              <strong>{profile.name}</strong>
              <span>{isAuthenticated ? `${activeRole} account` : `Demo ${activeRole} view`}</span>
            </div>
            <Settings size={16} className="profile-settings" />
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(true)}>
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={15} />
            <strong>{page}</strong>
          </div>
          <form className="top-search" onSubmit={onSearchSubmit}>
            <Search size={17} />
            <input
              aria-label="Search all services"
              title="Unmatched searches may be sent to Gemini. Avoid personal details."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search services or ask a question..."
            />
            <kbd>⌘ K</kbd>
          </form>
          <div className="top-actions">
            <button
              className="icon-button theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              aria-pressed={theme === "dark"}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => onNavigate("Notifications")}>
              <Bell size={19} />
              <i />
            </button>
            {!isAuthenticated && page !== "Sign in" && (
              <button className="button button-outline header-signin" onClick={() => onNavigate("Sign in")}>
                Sign in
              </button>
            )}
            <div className="profile-menu-wrap">
              <button
                className="top-profile"
                onClick={() => setProfileMenu((open) => !open)}
                aria-expanded={profileMenu}
              >
                <div className="avatar avatar-small">{getInitials(profile.name)}</div>
                <span className="top-profile-name">{profile.name.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </button>
              {profileMenu && (
                <div className="profile-dropdown">
                  <div className="dropdown-heading">
                    {authUserEmail || profile.email || "OneHub guest"}
                    <small>{isAuthenticated ? `${activeRole} · Firebase account` : "Guest demo session"}</small>
                  </div>
                  <button onClick={() => onNavigate("Settings")}><Settings size={16} /> Profile & settings</button>
                  {isAuthenticated ? (
                    <button onClick={() => { setProfileMenu(false); onSignOut(); }}>
                      <LogOut size={16} /> Sign out
                    </button>
                  ) : (
                    <button onClick={() => onNavigate("Sign in")}>
                      <ShieldCheck size={16} /> Sign in / create account
                    </button>
                  )}
                  <div className="dropdown-note">
                    {isAuthenticated
                      ? "Demo records and documents remain browser-only."
                      : "Create an account when Firebase is configured."}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">
          <div className="demo-banner">
            <span className="demo-dot" /> Phase 1 workspace
            <span>Sample listings · Local-only demo data · No real bookings, applications or payments</span>
          </div>
          {storageError && (
            <div className="storage-warning" role="alert">
              Browser storage is unavailable or full. Changes may not persist after you leave this page.
            </div>
          )}
          {authStatusError && <div className="storage-warning" role="alert">{authStatusError}</div>}
          {children}
        </main>

        <footer className="site-footer">
          <span>© 2026 OneHub</span>
          <span>Everything important. One connected experience.</span>
          <button onClick={() => onNotify("Phase 1 uses sample listings and local browser storage; no live bookings or payments.")}>
            About this build
          </button>
        </footer>
      </div>

      {page !== "AI Assistant" && (
        <button className="assistant-launcher" onClick={() => onNavigate("AI Assistant")}>
          <MessageCircle size={17} />
          <span>Ask AION</span>
        </button>
      )}
      {toast && <div className="toast"><CheckCircle2 size={18} />{toast}</div>}
      <input
        ref={uploadRef}
        className="sr-only"
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
        onChange={onFileUpload}
        aria-label="Upload a private document"
      />
    </div>
  );
}
