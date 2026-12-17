import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ClearCustomPath,
  GetAccount,
  GetState,
  OpenApp,
  OpenRelease,
  OpenRepo,
  SetCustomPath,
  SignOut,
} from "../wailsjs/go/main/App";
import type { main } from "../wailsjs/go/models";
import terraLogo from "./assets/terra-open-iniciative-banner.png";
import terraMark from "../../docs/img/marks/terra-eo-patch.png";
import terraGroundTruth from "../../docs/img/marks/terra-ground-truth-patch.png";
import climateRiskMark from "./assets/terra-clima-risk.png";
import illegalMiningMark from "./assets/terra-illegal-mining.png";
import ProfilePage from "./ProfilePage";
import {
  CloseIcon,
  DeleteIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  OpenIcon,
  RefreshIcon,
  ReleaseIcon,
  RepositoryIcon,
  SaveIcon,
  SignInIcon,
  SignOutIcon,
  UserIcon,
} from "./TerraIcons";
import "./App.css";

type AccountInfo = main.AccountInfo;
type AppInfo = main.AppInfo;
type LauncherState = main.LauncherState;

type ResearchProgram = {
  id: string;
  name: string;
  topics: string;
  description: string;
  icon: string;
};

const HIDDEN_PROGRAMS_STORAGE_KEY = "terra.hiddenResearchPrograms";

function loadHiddenPrograms(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(HIDDEN_PROGRAMS_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "boolean") {
        result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

const icons: Record<string, string> = {
  "terra-eo": terraMark,
  "terra-ground-truth": terraGroundTruth,
};

const researchPrograms: ResearchProgram[] = [
  {
    id: "children-climate-risk",
    name: "TERRA Children Climate Risk",
    topics: "Education access · Climate change · Infrastructure · Territorial vulnerability",
    description:
      "Investigates disruptions to school access across the Legal Amazon and how extreme weather, seasonal changes, road conditions, and river navigability affect children's journeys to school.",
    icon: climateRiskMark,
  },
  {
    id: "amazon-mining-environmental-change",
    name: "TERRA Amazon Mining & Environmental Change",
    topics: "Illegal mining · Environmental change · Public policy · Remote sensing",
    description:
      "Investigates illegal mining and environmental change in the Brazilian Amazon through Earth observation, geospatial analysis, and causal inference. It also examines the effects and lasting impact of public interventions.",
    icon: illegalMiningMark,
  },
];

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Unexpected error.";
}

function formatVersion(version: string): string {
  return version ? `v${version}` : "—";
}

function accountInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase()).join("") || "?";
}

function formatDate(value: string): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function pathPlaceholder(platform?: string): string {
  switch (platform) {
    case "darwin":
      return "/Applications/TERRA.app";
    case "windows":
      return "C:\\Program Files\\TERRA\\TERRA.exe";
    case "linux":
      return "/opt/terra/terra";
    default:
      return "Application path";
  }
}

function statusLabel(app: AppInfo): string {
  switch (app.status) {
    case "installed":
      return "Installed";
    case "update":
      return app.releaseHasAssets ? "Update available" : "Newer release";
    case "not-installed":
      return "Not installed";
    case "no-release":
      return "No releases";
    case "error":
      return "Check failed";
    default:
      return app.status;
  }
}

function statusTone(app: AppInfo): string {
  switch (app.status) {
    case "installed":
      return "installed";
    case "update":
      return "update";
    case "error":
      return "error";
    default:
      return "muted";
  }
}

function installedLabel(app: AppInfo): string {
  if (!app.installed) {
    return "Not installed";
  }
  return app.installedVersion ? formatVersion(app.installedVersion) : "Unknown";
}

function isMissingValue(value: string): boolean {
  return value === "—" || value === "Not installed" || value === "None" || value === "Unknown";
}

function latestLabel(app: AppInfo): string {
  if (app.latestVersion) {
    return formatVersion(app.latestVersion);
  }
  if (app.status === "no-release") {
    return "None";
  }
  return "—";
}

type StateTone = "neutral" | "accent" | "warning" | "danger";

type StateBlock = {
  tone: StateTone;
  title: string;
  detail: string;
};

function stateBlock(app: AppInfo): StateBlock | null {
  if (app.error) {
    return {
      tone: "danger",
      title: "Check failed",
      detail: app.error,
    };
  }

  const installed = app.installedVersion ? formatVersion(app.installedVersion) : "Unknown";
  const latest = app.latestVersion ? formatVersion(app.latestVersion) : "None";

  if (app.updateAvailable) {
    return {
      tone: app.releaseHasAssets ? "accent" : "warning",
      title: app.releaseHasAssets ? "Update available" : "Newer release",
      detail: app.releaseHasAssets
        ? `Installed ${installed} → latest ${latest}. Download from the release page.`
        : `Installed ${installed} → latest ${latest}. No binary assets are published for this release.`,
    };
  }

  if (app.latestVersion && !app.releaseHasAssets) {
    return {
      tone: "warning",
      title: "No binary assets",
      detail: `Release ${latest} has no published installer assets.`,
    };
  }

  return null;
}

function StatePanel({ app }: { app: AppInfo }) {
  const block = stateBlock(app);
  if (!block) {
    return null;
  }
  return (
    <div className={`state-panel state-panel--${block.tone}`}>
      <span className="state-panel__title">{block.title}</span>
      <span className="state-panel__detail">{block.detail}</span>
    </div>
  );
}

function releaseNotesLabel(app: AppInfo): string {
  return app.latestVersion
    ? `Release notes · ${formatVersion(app.latestVersion)}`
    : "Release notes";
}

function releaseNotesText(app: AppInfo): string {
  if (app.releaseNotes) {
    return app.releaseNotes;
  }
  return app.latestVersion
    ? "This release has no notes."
    : "No release has been published.";
}

function App() {
  const [state, setState] = useState<LauncherState | null>(null);
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const accountRequest = useRef(0);
  const accountMutation = useRef(false);
  const workspace = useRef<HTMLDivElement>(null);
  const signOutDialog = useRef<HTMLDialogElement>(null);
  const profileTrigger = useRef<HTMLButtonElement>(null);
  const railProfile = useRef<HTMLButtonElement>(null);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<"applications" | "profile">("applications");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingApp, setEditingApp] = useState<AppInfo | null>(null);
  const [hiddenPrograms, setHiddenPrograms] = useState<Record<string, boolean>>(loadHiddenPrograms);

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDDEN_PROGRAMS_STORAGE_KEY, JSON.stringify(hiddenPrograms));
    } catch {
      // Ignore storage quota or access errors.
    }
  }, [hiddenPrograms]);
  const [pathDraft, setPathDraft] = useState("");
  const [pathError, setPathError] = useState<string | null>(null);

  const load = useCallback(async (force: boolean) => {
    setError(null);
    if (force) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const nextState = await GetState(force);
      setState(nextState);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const refreshAccount = useCallback(async () => {
    if (accountMutation.current) {
      return;
    }
    const request = ++accountRequest.current;
    try {
      const nextAccount = await GetAccount();
      if (request === accountRequest.current) {
        setAccount(nextAccount);
      }
    } catch (readError) {
      if (request === accountRequest.current) {
        setAccount({ id: "", signedIn: false, displayName: "", email: "", avatarUri: "",
          coverUri: "", badgeUri: "", error: errorMessage(readError) });
      }
    }
  }, []);

  const runAccountAction = async (action: () => Promise<AccountInfo>) => {
    if (accountMutation.current) {
      throw new Error("An account change is already in progress.");
    }
    accountMutation.current = true;
    ++accountRequest.current;
    setAccountBusy(true);
    try {
      setAccount(await action());
    } finally {
      accountMutation.current = false;
      setAccountBusy(false);
      void refreshAccount();
    }
  };

  const requestSignOut = () => {
    if (!account?.signedIn) return;
    setSignOutError(null);
    signOutDialog.current?.showModal();
  };

  const confirmSignOut = async () => {
    if (!account?.signedIn) return;
    setSignOutError(null);
    try {
      await runAccountAction(() => SignOut(account.id));
      signOutDialog.current?.close();
    } catch (error) {
      setSignOutError(errorMessage(error));
    }
  };

  const openProfile = () => {
    setActivePage("profile");
    void refreshAccount();
  };

  useLayoutEffect(() => {
    if (workspace.current) {
      workspace.current.scrollTop = 0;
    }
  }, [activePage]);

  useEffect(() => {
    void load(false);
  }, [load]);

  useEffect(() => {
    void refreshAccount();
    const onFocus = () => void refreshAccount();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshAccount]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || signOutDialog.current?.open) return;
      if (editingApp) {
        setEditingApp(null);
      } else if (activePage === "profile" && !accountBusy) {
        event.preventDefault();
        setActivePage("applications");
        requestAnimationFrame(() => {
          const rail = railProfile.current;
          const target = rail && rail.getClientRects().length > 0 ? rail : profileTrigger.current;
          target?.focus({ preventScroll: true });
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingApp, activePage, accountBusy]);

  const handleOpen = async (app: AppInfo) => {
    setError(null);
    try {
      await OpenApp(app.id);
    } catch (openError) {
      setError(errorMessage(openError));
    }
  };

  const handleRelease = async (app: AppInfo) => {
    setError(null);
    try {
      await OpenRelease(app.id);
    } catch (releaseError) {
      setError(errorMessage(releaseError));
    }
  };

  const handleRepo = async (app: AppInfo) => {
    setError(null);
    try {
      await OpenRepo(app.id);
    } catch (repoError) {
      setError(errorMessage(repoError));
    }
  };

  const beginEditing = (app: AppInfo) => {
    setEditingApp(app);
    setPathDraft(app.customPath || app.installPath || "");
    setPathError(null);
  };

  const savePath = async () => {
    if (!editingApp) {
      return;
    }
    setError(null);
    setPathError(null);
    try {
      if (pathDraft.trim() === "") {
        await ClearCustomPath(editingApp.id);
      } else {
        await SetCustomPath(editingApp.id, pathDraft.trim());
      }
      setEditingApp(null);
      await load(false);
    } catch (pathError) {
      setPathError(errorMessage(pathError));
    }
  };

  const clearPath = async () => {
    if (!editingApp) {
      return;
    }
    setError(null);
    setPathError(null);
    try {
      await ClearCustomPath(editingApp.id);
      setEditingApp(null);
      await load(false);
    } catch (pathError) {
      setPathError(errorMessage(pathError));
    }
  };

  const apps = state?.apps ?? [];
  const installedCount = apps.filter((app) => app.installed).length;
  const updateCount = apps.filter((app) => app.updateAvailable).length;

  return (
    <div className="app-shell">
      <aside className="rail" aria-label="TERRA Launcher">
        <span className="rail__rule" />
        <span className="rail__label">Launcher</span>
        <span className="rail__spacer" />
        <div className="rail__actions">
          <button
            className="rail__action"
            type="button"
            title={refreshing ? "Checking for updates…" : "Check for updates"}
            aria-label="Check for updates"
            onClick={() => void load(true)}
            disabled={loading || refreshing}
            aria-busy={refreshing}
          >
            <RefreshIcon className={refreshing ? "icon--spinning" : undefined} />
          </button>
          {account?.signedIn && (
            <button
              className="rail__action rail__action--danger"
              type="button"
              title="Sign out of TERRA"
              aria-label="Sign out of TERRA"
              disabled={accountBusy}
              onClick={requestSignOut}
            >
              <SignOutIcon />
            </button>
          )}
        </div>
        <button
          ref={railProfile}
          className={[
            "rail__account",
            account?.signedIn ? "" : "rail__account--empty",
            account?.error ? "rail__account--error" : "",
            activePage === "profile" ? "rail__account--active" : "",
          ].filter(Boolean).join(" ")}
          type="button"
          title={account?.signedIn
            ? `Open profile · ${account.displayName || "TERRA user"}`
            : "Sign in or create an account"}
          aria-label={account?.signedIn ? "Open profile" : "Sign in or create an account"}
          aria-current={activePage === "profile" ? "page" : undefined}
          onClick={openProfile}
        >
          {account?.signedIn ? (
            account.avatarUri
              ? <img src={account.avatarUri} alt="" />
              : <span>{accountInitials(account.displayName)}</span>
          ) : (
            <SignInIcon />
          )}
        </button>
        <span className="rail__version">{formatVersion(state?.version ?? "")}</span>
      </aside>

      <div className="workspace" ref={workspace}>
        <header className="topbar">
          <div className="topbar__brand">
            <img className="topbar__logo" src={terraLogo} alt="" />
            <div className="topbar__title">
              <h1>TERRA Open Initiative</h1>
              <p className="topbar__description">
                An independent, nongovernmental initiative dedicated to the development of scientific research and tools for Earth Observation and Remote Sensing, with applications addressing challenges associated with the United Nations Sustainable Development Goals (SDGs).
              </p>
            </div>
          </div>
          <div className="topbar__actions">
            {activePage === "applications" && (
              <button
                ref={profileTrigger}
                className="toolbar-icon toolbar-icon--compact"
                type="button"
                title={account?.signedIn ? "Profile" : "Sign in or create an account"}
                aria-label={account?.signedIn ? "Open profile" : "Sign in or create an account"}
                onClick={openProfile}
              >
                {account?.signedIn ? <UserIcon /> : <SignInIcon />}
              </button>
            )}
            {account?.signedIn && (
              <button
                className="toolbar-icon toolbar-icon--compact"
                type="button"
                title="Sign out of TERRA"
                aria-label="Sign out of TERRA"
                disabled={accountBusy}
                onClick={requestSignOut}
              >
                <SignOutIcon />
              </button>
            )}
            <button
              className="toolbar-icon toolbar-icon--compact"
              type="button"
              title={refreshing ? "Checking for updates…" : "Check for updates"}
              aria-label="Check for updates"
              onClick={() => void load(true)}
              disabled={loading || refreshing}
              aria-busy={refreshing}
            >
              <RefreshIcon className={refreshing ? "icon--spinning" : undefined} />
            </button>
          </div>
        </header>

        {activePage === "profile" ? (
          <ProfilePage
            account={account}
            busy={accountBusy}
            runAccountAction={runAccountAction}
            onRetry={() => void refreshAccount()}
            appNames={Object.fromEntries(apps.map((app) => [app.id, app.name]))}
          />
        ) : (
          <>
            {error && (
              <div className="alert" role="alert">
                <span className="alert__text">{error}</span>
                <button
                  className="button button--quiet button--small"
                  type="button"
                  onClick={() => setError(null)}
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="section-header">
              <h2 className="section-title section-title--icon" id="applications-title">
                Applications
              </h2>
              {apps.length > 0 && (
                <div className="section-summary" aria-label="Applications summary">
                  <span>{installedCount}/{apps.length} installed</span>
                  {updateCount > 0 && (
                    <span className="section-summary__accent">
                      {updateCount} {updateCount === 1 ? "update" : "updates"}
                    </span>
                  )}
                </div>
              )}
            </div>

            {loading && !state ? (
              <div className="loading">
                <span className="spinner" />
                <span>Reading application state…</span>
              </div>
            ) : (
              <main className="application-list" aria-labelledby="applications-title" aria-busy={loading || refreshing}>
                {apps.map((app) => {
                  const installedText = installedLabel(app);
                  const latestText = latestLabel(app);
                  const publishedText = formatDate(app.publishedAt);
                  const canOpen = Boolean(app.installed && app.installPath);

                  return (
                    <article className="application" key={app.id}>
                      <header className="application__header">
                        <div className="application__brand">
                          <img className="application__icon" src={icons[app.id]} alt="" />
                          <div className="application__identity">
                            <div className="application__title-row">
                              <h3>{app.name}</h3>
                              <span className={`status status--${statusTone(app)}`}>
                                <span className="status__dot" />
                                {statusLabel(app)}
                              </span>
                              {app.development && (
                                <span className="status status--dev" title="Local development build">
                                  Development
                                </span>
                              )}
                            </div>
                            <p className="application__tagline">{app.tagline}</p>
                          </div>
                        </div>

                        <div className="application__actions">
                          <button
                            className="button button--quiet"
                            type="button"
                            onClick={() => beginEditing(app)}
                          >
                            <FolderIcon /> Set path
                          </button>
                          <button
                            className="button button--ghost"
                            type="button"
                            onClick={() => {
                              if (app.latestVersion) {
                                void handleRelease(app);
                              } else {
                                void handleRepo(app);
                              }
                            }}
                          >
                            {app.latestVersion ? <ReleaseIcon /> : <RepositoryIcon />}
                            {app.latestVersion ? "Release page" : "Repository"}
                          </button>
                          <button
                            className="button button--primary"
                            type="button"
                            onClick={() => void handleOpen(app)}
                            disabled={!canOpen}
                            title={!canOpen ? "Not installed — download from Release page or set path" : `Open ${app.name}`}
                          >
                            <OpenIcon /> Open
                          </button>
                        </div>
                      </header>

                      <dl className="facts">
                        <div>
                          <dt>Installed</dt>
                          <dd
                            className={isMissingValue(installedText) ? "value--missing" : undefined}
                            title={installedText}
                          >
                            {installedText}
                          </dd>
                        </div>
                        <div>
                          <dt>Latest release</dt>
                          <dd
                            className={isMissingValue(latestText) ? "value--missing" : undefined}
                            title={latestText}
                          >
                            {latestText}
                          </dd>
                        </div>
                        <div>
                          <dt>Published</dt>
                          <dd
                            className={isMissingValue(publishedText) ? "value--missing" : undefined}
                            title={publishedText}
                          >
                            {publishedText}
                          </dd>
                        </div>
                      </dl>

                      <div className="application__body">
                        <p className="application__description">{app.description}</p>
                        <StatePanel app={app} />
                        {!canOpen && !app.error && (
                          <p className="application__readiness">
                            To launch locally, install from the {app.latestVersion ? "release page" : "repository"} or configure an existing binary with Set path.
                          </p>
                        )}
                      </div>

                      <div className="application__provenance">
                        {(app.customPath || app.installPath) && (
                          <p className="custom-path" title={app.customPath || app.installPath}>
                            <strong>{app.customPath ? "Custom path" : "Install path"}</strong>
                            <span>{app.customPath || app.installPath}</span>
                          </p>
                        )}

                        <details className="release-notes">
                          <summary>{releaseNotesLabel(app)}</summary>
                          <pre>{releaseNotesText(app)}</pre>
                        </details>
                      </div>
                    </article>
                  );
                })}
              </main>
            )}

            <section className="research-section" aria-labelledby="research-title">
              <div className="section-header">
                <h2 className="section-title section-title--icon" id="research-title">
                  Research
                </h2>
                <div className="section-summary">
                  <span>{researchPrograms.length} programs</span>
                </div>
              </div>
              <div className="research-list">
                {researchPrograms.map((program) => {
                  const isHidden = Boolean(hiddenPrograms[program.id]);
                  return (
                    <article
                      className={isHidden ? "research-program research-program--hidden" : "research-program"}
                      key={program.id}
                    >
                      <button
                        className="research-program__visibility"
                        type="button"
                        aria-pressed={isHidden}
                        aria-label={isHidden ? `Show ${program.name}` : `Hide ${program.name}`}
                        title={isHidden ? "Show details" : "Hide details"}
                        onClick={() =>
                          setHiddenPrograms((prev) => ({
                            ...prev,
                            [program.id]: !prev[program.id],
                          }))
                        }
                      >
                        {isHidden ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                      <div className="research-program__content" aria-hidden={isHidden}>
                        <header className="research-program__header">
                          <img className="research-program__icon" src={program.icon} alt="" />
                          <div className="research-program__heading">
                            <h3>{program.name}</h3>
                            <ul className="research-program__topics" aria-label="Research topics">
                              {program.topics.split(" · ").map((topic) => (
                                <li key={topic}>{topic}</li>
                              ))}
                            </ul>
                          </div>
                        </header>
                        <p className="research-program__description">{program.description}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <footer className="footer">
          <span>TERRA Launcher {formatVersion(state?.version ?? "")}</span>
        </footer>
      </div>

      <dialog ref={signOutDialog} className="session-dialog" aria-labelledby="signout-title"
        aria-describedby="signout-warning"
        onCancel={(event) => { if (accountBusy) event.preventDefault(); }}>
        <h2 id="signout-title">Sign out of TERRA?</h2>
        <p id="signout-warning">
          This signs out of your TERRA account everywhere on this device. The shared session in
          TERRA Earth Observation and TERRA Ground Truth will also end.
        </p>
        {signOutError && <p className="profile-feedback--error" role="alert">{signOutError}</p>}
        <div className="session-dialog__actions">
          <button className="button button--ghost" type="button" autoFocus
            disabled={accountBusy} onClick={() => signOutDialog.current?.close()}>
            Cancel
          </button>
          <button className="button button--danger" type="button"
            disabled={accountBusy} onClick={() => void confirmSignOut()}>
            {accountBusy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </dialog>

      {editingApp && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setEditingApp(null)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="path-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal__head">
              <img src={icons[editingApp.id]} alt="" />
              <h2 id="path-title">Set application path</h2>
              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={() => setEditingApp(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="modal__body">
              <p id="path-help">
                TERRA Launcher uses this path to open {editingApp.name}. On macOS, select
                the <code>.app</code> bundle; on Windows, the executable; on Linux, the
                executable or AppImage.
              </p>
              <label className="modal__label" htmlFor="app-path">
                Application path
              </label>
              <input
                autoFocus
                id="app-path"
                type="text"
                value={pathDraft}
                onChange={(event) => setPathDraft(event.target.value)}
                placeholder={pathPlaceholder(state?.platform)}
                aria-describedby={pathError ? "path-help path-error" : "path-help"}
                aria-invalid={Boolean(pathError)}
                spellCheck={false}
              />
              {pathError && (
                <p className="modal__error" id="path-error" role="alert">
                  {pathError}
                </p>
              )}
            </div>
            <div className="modal__actions">
              {editingApp.customPath && (
                <button
                  className="button button--danger-quiet"
                  type="button"
                  onClick={() => void clearPath()}
                >
                  <DeleteIcon /> Remove path
                </button>
              )}
              <span className="spacer" />
              <button
                className="button button--ghost"
                type="button"
                onClick={() => setEditingApp(null)}
              >
                Cancel
              </button>
              <button
                className="button button--primary"
                type="button"
                onClick={() => void savePath()}
              >
                <SaveIcon /> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
