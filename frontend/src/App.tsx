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
} from "../bindings/terra-launcher/app";
import type { AccountInfo, AppInfo, LauncherState } from "../bindings/terra-launcher/models";
import terraLogo from "./assets/terra-open-iniciative-banner.png";
import terraMark from "../../docs/img/marks/terra-eo-patch.png";
import terraGroundTruth from "../../docs/img/marks/terra-ground-truth-patch.png";
import climateRiskMark from "./assets/terra-clima-risk.png";
import illegalMiningMark from "./assets/terra-illegal-mining.png";
import ambientApps from "./assets/amazon-edge.webp";
import ambientResearch from "./assets/santarem.webp";
import ambientProfile from "./assets/profile-cerrado.webp";
import ProfilePage from "./ProfilePage";
import {
  AppsIcon,
  CloseIcon,
  DeleteIcon,
  ExternalArrowIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  MoreIcon,
  OpenIcon,
  RefreshIcon,
  ReleaseIcon,
  RepositoryIcon,
  ResearchIcon,
  SaveIcon,
  SidebarIcon,
  SignInIcon,
  SignOutIcon,
  UserIcon,
} from "./TerraIcons";
import "./App.css";

type PageId = "applications" | "research" | "profile";

type ResearchProgram = {
  id: string;
  name: string;
  topics: string;
  description: string;
  icon: string;
};

const HIDDEN_PROGRAMS_STORAGE_KEY = "terra.hiddenResearchPrograms";
const SIDEBAR_COLLAPSED_STORAGE_KEY = "terra.sidebarCollapsed";

function loadHiddenPrograms(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(HIDDEN_PROGRAMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "boolean") result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

function loadSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

const icons: Record<string, string> = {
  "terra-eo": terraMark,
  "terra-ground-truth": terraGroundTruth,
};

const ambientByPage: Record<PageId, string> = {
  applications: ambientApps,
  research: ambientResearch,
  profile: ambientProfile,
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
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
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
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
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
  if (!app.installed) return "Not installed";
  return app.installedVersion ? formatVersion(app.installedVersion) : "Unknown";
}

function isMissingValue(value: string): boolean {
  return value === "—" || value === "Not installed" || value === "None" || value === "Unknown";
}

function latestLabel(app: AppInfo): string {
  if (app.latestVersion) return formatVersion(app.latestVersion);
  if (app.status === "no-release") return "None";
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
  if (!block) return null;
  return (
    <div className={`state-callout state-callout--${block.tone}`}>
      <span className="state-callout__title">{block.title}</span>
      <span className="state-callout__detail">{block.detail}</span>
    </div>
  );
}

function releaseNotesLabel(app: AppInfo): string {
  return app.latestVersion
    ? `Release notes · ${formatVersion(app.latestVersion)}`
    : "Release notes";
}

function releaseNotesText(app: AppInfo): string {
  if (app.releaseNotes) return app.releaseNotes;
  return app.latestVersion
    ? "This release has no notes."
    : "No release has been published.";
}

function versionSummary(app: AppInfo): { left: string; right?: string; isUpdate: boolean } {
  if (app.installed && app.updateAvailable && app.latestVersion) {
    return {
      left: app.installedVersion ? formatVersion(app.installedVersion) : "Installed",
      right: formatVersion(app.latestVersion),
      isUpdate: true,
    };
  }
  if (app.installed && app.installedVersion) {
    return { left: formatVersion(app.installedVersion), isUpdate: false };
  }
  if (app.latestVersion) {
    return { left: formatVersion(app.latestVersion), isUpdate: false };
  }
  return { left: "No release", isUpdate: false };
}

function pageTitle(page: PageId): string {
  switch (page) {
    case "applications":
      return "Applications";
    case "research":
      return "Research";
    case "profile":
      return "Profile";
  }
}

function AppSkeleton() {
  return (
    <div className="app-grid" aria-busy="true" aria-label="Reading application state">
      {[0, 1].map((item) => (
        <div className="app-card app-card--skeleton" key={item}>
          <div className="skeleton-row">
            <div className="skeleton skeleton--icon" />
            <div className="skeleton-stack">
              <div className="skeleton skeleton--title" />
              <div className="skeleton skeleton--subtitle" />
            </div>
          </div>
          <div className="skeleton-facts">
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
          </div>
          <div className="skeleton skeleton--body" />
          <div className="skeleton skeleton--body-short" />
        </div>
      ))}
    </div>
  );
}

function App() {
  const [state, setState] = useState<LauncherState | null>(null);
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const accountRequest = useRef(0);
  const accountMutation = useRef(false);
  const workspace = useRef<HTMLDivElement>(null);
  const signOutDialog = useRef<HTMLDialogElement>(null);
  const sidebarProfileRef = useRef<HTMLButtonElement>(null);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<PageId>("applications");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(loadSidebarCollapsed);
  const [scrolled, setScrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingApp, setEditingApp] = useState<AppInfo | null>(null);
  const [notesApp, setNotesApp] = useState<AppInfo | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [hiddenPrograms, setHiddenPrograms] = useState<Record<string, boolean>>(loadHiddenPrograms);
  const [pathDraft, setPathDraft] = useState("");
  const [pathError, setPathError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDDEN_PROGRAMS_STORAGE_KEY, JSON.stringify(hiddenPrograms));
    } catch {
      // Ignore storage quota or access errors.
    }
  }, [hiddenPrograms]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, sidebarCollapsed ? "1" : "0");
    } catch {
      // Ignore storage quota or access errors.
    }
  }, [sidebarCollapsed]);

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
    if (accountMutation.current) return;
    const request = ++accountRequest.current;
    try {
      const nextAccount = await GetAccount();
      if (request === accountRequest.current) {
        setAccount(nextAccount);
      }
    } catch (readError) {
      if (request === accountRequest.current) {
        setAccount({
          id: "",
          signedIn: false,
          displayName: "",
          email: "",
          avatarUri: "",
          coverUri: "",
          badgeUri: "",
          error: errorMessage(readError),
        });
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
    } catch (err) {
      setSignOutError(errorMessage(err));
    }
  };

  const navigateTo = (page: PageId) => {
    setActivePage(page);
    if (page === "profile") {
      void refreshAccount();
    }
  };

  useLayoutEffect(() => {
    if (workspace.current) {
      workspace.current.scrollTop = 0;
      setScrolled(false);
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
      if (openMenuId) {
        setOpenMenuId(null);
      } else if (notesApp) {
        setNotesApp(null);
      } else if (editingApp) {
        setEditingApp(null);
      } else if (activePage === "profile" && !accountBusy) {
        event.preventDefault();
        setActivePage("applications");
        requestAnimationFrame(() => sidebarProfileRef.current?.focus({ preventScroll: true }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openMenuId, notesApp, editingApp, activePage, accountBusy]);

  useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [openMenuId]);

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
    if (!editingApp) return;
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
    } catch (err) {
      setPathError(errorMessage(err));
    }
  };

  const clearPath = async () => {
    if (!editingApp) return;
    setError(null);
    setPathError(null);
    try {
      await ClearCustomPath(editingApp.id);
      setEditingApp(null);
      await load(false);
    } catch (err) {
      setPathError(errorMessage(err));
    }
  };

  const apps = state?.apps ?? [];
  const installedCount = apps.filter((app) => app.installed).length;
  const updateCount = apps.filter((app) => app.updateAvailable).length;
  const errorCount = apps.filter((app) => app.status === "error").length;

  return (
    <div className={sidebarCollapsed ? "app-shell app-shell--collapsed" : "app-shell"}>
      {/* ── Edge-to-Edge Background Extension Layer (Apple HIG backgroundExtensionEffect) ── */}
      <div className="app-ambient" aria-hidden="true">
        <img
          key={activePage}
          className="app-ambient__image"
          src={ambientByPage[activePage]}
          alt=""
        />
        <div className="app-ambient__scrim" />
      </div>

      {/* ── Functional Layer: Floating Liquid Glass Sidebar (macOS HIG, max 2 levels) ── */}
      <aside className="sidebar" aria-label="TERRA Launcher navigation">
        <div className="sidebar__top">
          <div className="sidebar__brand">
            <img className="sidebar__logo" src={terraLogo} alt="" />
            <div className="sidebar__brand-text">
              <span className="sidebar__name">TERRA</span>
              <span className="sidebar__sub">Launcher</span>
            </div>
          </div>
          <button
            className="icon-btn"
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSidebarCollapsed((value) => !value)}
          >
            <SidebarIcon />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Primary">
          <div className="sidebar__group">
            <span className="sidebar__group-label">Workspace</span>
            <button
              className={activePage === "applications" ? "nav-item nav-item--active" : "nav-item"}
              type="button"
              aria-current={activePage === "applications" ? "page" : undefined}
              title="Applications"
              onClick={() => navigateTo("applications")}
            >
              <AppsIcon />
              <span className="nav-item__label">Applications</span>
              {updateCount > 0 && (
                <span className="nav-item__badge nav-item__badge--accent" aria-label={`${updateCount} updates`}>
                  {updateCount}
                </span>
              )}
            </button>
            <button
              className={activePage === "research" ? "nav-item nav-item--active" : "nav-item"}
              type="button"
              aria-current={activePage === "research" ? "page" : undefined}
              title="Research"
              onClick={() => navigateTo("research")}
            >
              <ResearchIcon />
              <span className="nav-item__label">Research</span>
              <span className="nav-item__badge">{researchPrograms.length}</span>
            </button>
          </div>

          <div className="sidebar__group">
            <span className="sidebar__group-label">Account</span>
            <button
              ref={sidebarProfileRef}
              className={[
                "nav-item",
                "nav-item--profile",
                activePage === "profile" ? "nav-item--active" : "",
                account?.error ? "nav-item--error" : "",
              ].filter(Boolean).join(" ")}
              type="button"
              aria-current={activePage === "profile" ? "page" : undefined}
              title={account?.signedIn
                ? `Profile · ${account.displayName || "TERRA user"}`
                : "Sign in or create an account"}
              onClick={() => navigateTo("profile")}
            >
              <span className="nav-avatar" aria-hidden="true">
                {account?.signedIn ? (
                  account.avatarUri
                    ? <img src={account.avatarUri} alt="" />
                    : <span>{accountInitials(account.displayName)}</span>
                ) : (
                  <UserIcon />
                )}
              </span>
              <span className="nav-item__stack">
                <span className="nav-item__label">
                  {account?.signedIn ? account.displayName || "TERRA user" : "Sign in"}
                </span>
                <span className="nav-item__meta">
                  {account?.signedIn ? "Profile & tokens" : "Local account"}
                </span>
              </span>
            </button>
          </div>
        </nav>

        <span className="sidebar__spacer" />

        {/* Quiet non-critical metadata near the bottom safe area */}
        <div className="sidebar__foot">
          <span className="sidebar__version">{formatVersion(state?.version ?? "")}</span>
        </div>
      </aside>

      {/* ── Content Stage with Floating Liquid Glass Toolbar ── */}
      <div
        className="workspace"
        ref={workspace}
        onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 4)}
      >
        <div className="toolbar-wrap">
        <header className={scrolled ? "toolbar toolbar--scrolled" : "toolbar"}>
          <div className="toolbar__leading">
            {sidebarCollapsed && (
              <button
                className="icon-btn toolbar__expand"
                type="button"
                aria-label="Expand sidebar"
                title="Expand sidebar"
                onClick={() => setSidebarCollapsed(false)}
              >
                <SidebarIcon />
              </button>
            )}
            <h1 className="toolbar__title">{pageTitle(activePage)}</h1>

            {/* Compact segmented switcher shown only when sidebar hides on narrow windows */}
            <nav className="segmented-nav" aria-label="Compact navigation">
              <button
                type="button"
                className={activePage === "applications" ? "segmented-nav__item segmented-nav__item--active" : "segmented-nav__item"}
                aria-current={activePage === "applications" ? "page" : undefined}
                onClick={() => navigateTo("applications")}
              >
                Apps
              </button>
              <button
                type="button"
                className={activePage === "research" ? "segmented-nav__item segmented-nav__item--active" : "segmented-nav__item"}
                aria-current={activePage === "research" ? "page" : undefined}
                onClick={() => navigateTo("research")}
              >
                Research
              </button>
              <button
                type="button"
                className={activePage === "profile" ? "segmented-nav__item segmented-nav__item--active" : "segmented-nav__item"}
                aria-current={activePage === "profile" ? "page" : undefined}
                onClick={() => navigateTo("profile")}
              >
                {account?.signedIn ? "Profile" : "Sign in"}
              </button>
            </nav>
          </div>

          {/* Monochromatic glass toolbar actions (HIG: reserve accent fill for primary action only) */}
          <div className="toolbar__actions">
            {activePage === "applications" && (
              <button
                className="icon-btn"
                type="button"
                title={refreshing ? "Checking for updates…" : "Check for updates"}
                aria-label="Check for updates"
                onClick={() => void load(true)}
                disabled={loading || refreshing}
                aria-busy={refreshing}
              >
                <RefreshIcon className={refreshing ? "icon--spinning" : undefined} />
              </button>
            )}
            {account?.signedIn ? (
              <button
                className="icon-btn"
                type="button"
                title="Sign out of TERRA"
                aria-label="Sign out of TERRA"
                disabled={accountBusy}
                onClick={requestSignOut}
              >
                <SignOutIcon />
              </button>
            ) : activePage !== "profile" ? (
              <button
                className="icon-btn"
                type="button"
                title="Sign in or create an account"
                aria-label="Sign in or create an account"
                onClick={() => navigateTo("profile")}
              >
                <SignInIcon />
              </button>
            ) : null}
          </div>
        </header>
        </div>

        <div className="workspace__inner">
          {activePage === "profile" ? (
            <ProfilePage
              account={account}
              busy={accountBusy}
              runAccountAction={runAccountAction}
              onRetry={() => void refreshAccount()}
              appNames={Object.fromEntries(apps.map((app) => [app.id, app.name]))}
            />
          ) : activePage === "research" ? (
            <section className="page-view" aria-labelledby="research-intro-title">
              <div className="page-intro">
                <h2 id="research-intro-title" className="page-intro__title">Research Programs</h2>
                <p className="page-intro__desc">
                  Scientific initiatives combining Earth observation, geospatial analysis, and causal inference across the Brazilian Amazon.
                </p>
              </div>

              <div className="research-grid">
                {researchPrograms.map((program) => {
                  const isHidden = Boolean(hiddenPrograms[program.id]);
                  return (
                    <article
                      className={isHidden ? "program-card program-card--hidden" : "program-card"}
                      key={program.id}
                    >
                      <button
                        className="program-card__toggle"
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
                      <div className="program-card__content" aria-hidden={isHidden}>
                        <div className="program-card__header">
                          <img className="program-card__icon" src={program.icon} alt="" />
                          <div className="program-card__heading">
                            <h3>{program.name}</h3>
                          </div>
                        </div>
                        <p className="program-card__description">{program.description}</p>
                        <ul className="program-card__topics" aria-label="Research topics">
                          {program.topics.split(" · ").map((topic) => (
                            <li key={topic}>{topic}</li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="page-view" aria-labelledby="apps-intro-title">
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

              <div className="page-intro page-intro--compact">
                <div className="page-intro__brand">
                  <img className="page-intro__logo" src={terraLogo} alt="" />
                  <div>
                    <h2 id="apps-intro-title" className="page-intro__title">TERRA Open Initiative</h2>
                    <p className="page-intro__desc">
                      Independent scientific research and tools for Earth Observation, Remote Sensing, and the United Nations SDGs.
                    </p>
                  </div>
                </div>
              </div>

              {/* ── Inline Macro Summary Row (zero nested boxes) ── */}
              {apps.length > 0 && (
                <div className="summary-row" role="region" aria-label="Applications summary">
                  <div className="summary-row__item">
                    <span className="summary-row__label">Installed</span>
                    <span className="summary-row__value">
                      {installedCount}
                      <span className="summary-row__denom"> / {apps.length}</span>
                    </span>
                  </div>
                  <div className="summary-row__item">
                    <span className="summary-row__label">Updates</span>
                    <span className={updateCount > 0 ? "summary-row__value summary-row__value--accent" : "summary-row__value"}>
                      {updateCount}
                    </span>
                  </div>
                  <div className="summary-row__item">
                    <span className="summary-row__label">Health</span>
                    <span className={errorCount > 0 ? "summary-row__value summary-row__value--danger" : "summary-row__value summary-row__value--ok"}>
                      {errorCount > 0 ? `${errorCount} error` : "Ready"}
                    </span>
                  </div>
                </div>
              )}

              {loading && !state ? (
                <AppSkeleton />
              ) : (
                <main className="app-grid" aria-label="Applications" aria-busy={loading || refreshing}>
                  {apps.map((app) => {
                    const publishedText = formatDate(app.publishedAt);
                    const canOpen = Boolean(app.installed && app.installPath);
                    const version = versionSummary(app);
                    const isMenuOpen = openMenuId === app.id;
                    const hasIssue = Boolean(app.error) || Boolean(app.latestVersion && !app.releaseHasAssets);

                    return (
                      <article className="app-card" key={app.id}>
                        {/* Clean top hairline bar: version + GitHub link */}
                        <div className="app-card__topbar">
                          <span className="app-card__version">
                            <span>{version.left}</span>
                            {version.isUpdate && version.right && (
                              <>
                                <span className="app-card__arrow" aria-hidden="true">→</span>
                                <strong className="app-card__version-target">{version.right}</strong>
                              </>
                            )}
                          </span>
                          <button
                            className="app-card__repo-link"
                            type="button"
                            onClick={() => void handleRepo(app)}
                          >
                            GitHub <ExternalArrowIcon />
                          </button>
                        </div>

                        {/* Identity row */}
                        <header className="app-card__header">
                          <img className="app-card__icon" src={icons[app.id]} alt="" />
                          <div className="app-card__identity">
                            <div className="app-card__title-row">
                              <h3>{app.name}</h3>
                              {app.development && (
                                <span className="status status--dev" title="Local development build">
                                  Dev
                                </span>
                              )}
                            </div>
                            <p className="app-card__tagline">{app.tagline}</p>
                          </div>
                        </header>

                        {/* Minimal body: status pill + optional error/warning + last updated */}
                        <div className="app-card__body">
                          <div className="app-card__status-row">
                            <span className={`status status--${statusTone(app)}`}>
                              <span className="status__dot" />
                              {statusLabel(app)}
                            </span>
                            {publishedText !== "—" && (
                              <span className="app-card__updated">Updated {publishedText}</span>
                            )}
                          </div>

                          {hasIssue && <StatePanel app={app} />}
                        </div>

                        {/* Decisive action bar + overflow menu */}
                        <footer className="app-card__actions">
                          {canOpen && app.updateAvailable && app.latestVersion ? (
                            <>
                              <button
                                className="button button--ghost app-card__btn"
                                type="button"
                                onClick={() => void handleOpen(app)}
                              >
                                <OpenIcon /> Open {app.installedVersion ? formatVersion(app.installedVersion) : ""}
                              </button>
                              <button
                                className="button button--primary app-card__btn"
                                type="button"
                                onClick={() => void handleRelease(app)}
                              >
                                <ReleaseIcon /> Update to {formatVersion(app.latestVersion)}
                              </button>
                            </>
                          ) : canOpen ? (
                            <button
                              className="button button--primary app-card__btn app-card__btn--full"
                              type="button"
                              onClick={() => void handleOpen(app)}
                            >
                              <OpenIcon /> Open
                            </button>
                          ) : (
                            <button
                              className="button button--primary app-card__btn app-card__btn--full"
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
                              {app.latestVersion ? "Download release" : "View repository"}
                            </button>
                          )}

                          <div
                            className="app-card__more"
                            onPointerDown={(event) => event.stopPropagation()}
                          >
                            <button
                              className="icon-btn app-card__more-btn"
                              type="button"
                              aria-label={`More actions for ${app.name}`}
                              aria-haspopup="menu"
                              aria-expanded={isMenuOpen}
                              onClick={() => setOpenMenuId(isMenuOpen ? null : app.id)}
                            >
                              <MoreIcon />
                            </button>
                            {isMenuOpen && (
                              <div className="card-menu" role="menu" aria-label={`${app.name} actions`}>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    beginEditing(app);
                                  }}
                                >
                                  <FolderIcon /> Set path…
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setNotesApp(app);
                                  }}
                                >
                                  <ReleaseIcon /> Release notes
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    if (app.latestVersion) {
                                      void handleRelease(app);
                                    } else {
                                      void handleRepo(app);
                                    }
                                  }}
                                >
                                  <RepositoryIcon /> {app.latestVersion ? "Open release page" : "Open repository"}
                                </button>
                                {(app.customPath || app.installPath) && (
                                  <>
                                    <div className="card-menu__rule" role="separator" />
                                    <div className="card-menu__meta" title={app.customPath || app.installPath}>
                                      <span>{app.customPath ? "Custom path" : "Installed path"}</span>
                                      <code>{app.customPath || app.installPath}</code>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </footer>
                      </article>
                    );
                  })}
                </main>
              )}
            </section>
          )}
        </div>
      </div>

      {/* ── Native Confirmation Dialog (Liquid Glass Regular) ── */}
      <dialog
        ref={signOutDialog}
        className="session-dialog"
        aria-labelledby="signout-title"
        aria-describedby="signout-warning"
        onCancel={(event) => { if (accountBusy) event.preventDefault(); }}
      >
        <h2 id="signout-title">Sign out of TERRA?</h2>
        <p id="signout-warning">
          This signs out of your TERRA account everywhere on this device. The shared session in
          TERRA Earth Observation and TERRA Ground Truth will also end.
        </p>
        {signOutError && <p className="profile-feedback--error" role="alert">{signOutError}</p>}
        <div className="session-dialog__actions">
          <button
            className="button button--ghost"
            type="button"
            autoFocus
            disabled={accountBusy}
            onClick={() => signOutDialog.current?.close()}
          >
            Cancel
          </button>
          <button
            className="button button--danger"
            type="button"
            disabled={accountBusy}
            onClick={() => void confirmSignOut()}
          >
            {accountBusy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </dialog>

      {/* ── Release Notes Modal (Liquid Glass Regular) ── */}
      {notesApp && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setNotesApp(null)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notes-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal__head">
              <img src={icons[notesApp.id]} alt="" />
              <h2 id="notes-title">{releaseNotesLabel(notesApp)}</h2>
              <button
                className="icon-btn"
                type="button"
                aria-label="Close"
                onClick={() => setNotesApp(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="modal__body">
              <p className="modal__desc">{notesApp.description}</p>
              <pre className="modal__notes">{releaseNotesText(notesApp)}</pre>
            </div>
            <div className="modal__actions">
              <span className="spacer" />
              <button
                className="button button--ghost"
                type="button"
                onClick={() => setNotesApp(null)}
              >
                Close
              </button>
              <button
                className="button button--primary"
                type="button"
                onClick={() => {
                  const target = notesApp;
                  setNotesApp(null);
                  if (target.latestVersion) {
                    void handleRelease(target);
                  } else {
                    void handleRepo(target);
                  }
                }}
              >
                {notesApp.latestVersion ? <ReleaseIcon /> : <RepositoryIcon />}
                {notesApp.latestVersion ? "Open release" : "Open repository"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Custom Path Modal (Liquid Glass Regular) ── */}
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
                className="icon-btn"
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
