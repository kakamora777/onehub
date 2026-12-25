import { ArrowRight, Check, Download, MailCheck, Moon, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHeading } from "../components/PageHeading";
import type { AppPage, Profile, Role, Theme } from "../types";
import { getInitials } from "../utils/format";

export function SettingsPage({
  profile,
  role,
  authenticated,
  emailVerified,
  authConfigured,
  setRole,
  theme,
  onThemeChange,
  onSubmit,
  onNavigate,
  onExportData,
  onSendVerification,
  onSendPasswordReset,
  onDeleteAccount,
}: {
  profile: Profile;
  role: Role;
  authenticated: boolean;
  emailVerified: boolean;
  authConfigured: boolean;
  setRole: (role: Role) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onNavigate: (page: AppPage) => void;
  onExportData: () => void;
  onSendVerification: () => Promise<void>;
  onSendPasswordReset: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);

  const handleAction = async (action: () => Promise<void>) => {
    setAccountBusy(true);
    try {
      await action();
    } finally {
      setAccountBusy(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="YOUR ONEHUB"
        title="Profile & settings"
        description="Account identity is managed by Firebase. Other profile details are stored in this browser only."
      />
      <div className="settings-layout">
        <form className="content-card settings-form" onSubmit={onSubmit}>
          <div className="settings-card-heading">
            <div className="avatar avatar-large">{getInitials(profile.name)}</div>
            <div>
              <h3>Your profile</h3>
              <span>Personal information</span>
            </div>
          </div>
          <div className="form-grid">
            <label>Full name<input name="name" defaultValue={profile.name} required /></label>
            <label>Email address<input name="email" type="email" defaultValue={profile.email} readOnly={authenticated} /></label>
            <label>Phone number<input name="phone" type="tel" defaultValue={profile.phone} placeholder="+91" /></label>
            <label>Location<input name="location" defaultValue={profile.location} placeholder="City, state" /></label>
            <label>Education<input name="education" defaultValue={profile.education} placeholder="Course or qualification" /></label>
            <label>
              Preferred language
              <select name="language" defaultValue={profile.language}>
                <option>English</option>
                <option>Hindi</option>
                <option>Telugu</option>
                <option>Kannada</option>
                <option>Tamil</option>
              </select>
            </label>
            <label className="form-full">
              Interests
              <input name="interests" defaultValue={profile.interests} placeholder="Separate interests with commas" />
            </label>
          </div>
          <button className="button button-primary" type="submit">
            Save profile on this device <Check size={16} />
          </button>

          <div className="settings-data-actions">
            <div className="eyebrow">DATA & PRIVACY</div>
            <div className="settings-action-row">
              <button className="button button-outline" type="button" onClick={onExportData}>
                <Download size={15} /> Export my local data (JSON)
              </button>
              {authenticated && !emailVerified && (
                <button
                  className="button button-outline"
                  type="button"
                  disabled={accountBusy}
                  onClick={() => void handleAction(onSendVerification)}
                >
                  <MailCheck size={15} /> Verify email
                </button>
              )}
              {authenticated && (
                <button
                  className="button button-outline"
                  type="button"
                  disabled={accountBusy}
                  onClick={() => void handleAction(onSendPasswordReset)}
                >
                  Reset password
                </button>
              )}
            </div>

            {authenticated && (
              <div className="settings-danger-zone">
                <strong>Delete account</strong>
                <p>Permanently removes your Firebase Authentication account. Firebase may ask you to sign in again first if your session is old.</p>
                {!confirmDelete ? (
                  <button
                    className="button button-outline button-small settings-delete-button"
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={14} /> Delete my account
                  </button>
                ) : (
                  <div className="settings-action-row">
                    <button
                      className="button button-primary button-small settings-delete-confirm"
                      type="button"
                      disabled={accountBusy}
                      onClick={() => void handleAction(onDeleteAccount)}
                    >
                      Confirm permanent deletion
                    </button>
                    <button className="button button-outline button-small" type="button" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>

        <aside className="settings-aside">
          <div className="content-card appearance-card">
            <div className="eyebrow">APPEARANCE</div>
            <h3>Choose your theme</h3>
            <p>Light mode is the default. Your choice is saved on this device.</p>
            <div className="theme-options" role="group" aria-label="Color theme">
              <button
                className={`theme-option ${theme === "light" ? "theme-option-active" : ""}`}
                type="button"
                aria-pressed={theme === "light"}
                onClick={() => onThemeChange("light")}
              >
                <Sun size={17} />
                <span>Light<small>Day</small></span>
              </button>
              <button
                className={`theme-option ${theme === "dark" ? "theme-option-active" : ""}`}
                type="button"
                aria-pressed={theme === "dark"}
                onClick={() => onThemeChange("dark")}
              >
                <Moon size={17} />
                <span>Dark<small>Night</small></span>
              </button>
            </div>
          </div>

          {authenticated ? (
            <div className="content-card">
              <div className="eyebrow">ACCOUNT ACCESS</div>
              <h3>{`${role[0].toLocaleUpperCase()}${role.slice(1)} account`}</h3>
              <p>
                Role is verified from Firebase ID token custom claims{emailVerified ? " · Email verified" : " · Email unverified"}.
                Privileged roles require trusted server-side provisioning.
              </p>
              {role !== "member" && (
                <button
                  className="button button-outline role-link"
                  onClick={() => onNavigate(role === "admin" ? "Admin dashboard" : "Provider dashboard")}
                >
                  Open {role} dashboard <ArrowRight size={15} />
                </button>
              )}
            </div>
          ) : authConfigured ? (
            <div className="content-card">
              <div className="eyebrow">ACCOUNT ACCESS</div>
              <h3>Sign in to your account</h3>
              <p>Admin and provider workspaces require trusted server-side role provisioning.</p>
              <button className="button button-outline role-link" onClick={() => onNavigate("Sign in")}>
                Go to sign in <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <div className="content-card">
              <div className="eyebrow">DEMO ROLE VIEW</div>
              <h3>Preview a workspace</h3>
              <p>Role switching is only a UI preview. It does not create access control or protect data.</p>
              <label>
                Workspace role
                <select value={role} onChange={(event) => setRole(event.target.value as Role)}>
                  <option value="member">Member</option>
                  <option value="provider">Provider</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              {role !== "member" && (
                <button
                  className="button button-outline role-link"
                  onClick={() => onNavigate(role === "admin" ? "Admin dashboard" : "Provider dashboard")}
                >
                  Open {role} dashboard <ArrowRight size={15} />
                </button>
              )}
            </div>
          )}

          <div className="privacy-banner privacy-small">
            <ShieldCheck size={17} />
            <div>
              <strong>Demo data is browser-only</strong>
              <p>Saved items, profile details, and documents are not synced or stored in a secure vault. Do not upload sensitive files.</p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
