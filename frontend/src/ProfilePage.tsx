import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import {
  RegisterAccount,
  SetDisplayName,
  SetProfilePicture,
  SignIn,
} from "../wailsjs/go/main/App";
import type { main } from "../wailsjs/go/models";
import {
  CameraIcon,
  CheckIcon,
  CloseIcon,
  DeleteIcon,
  ImageIcon,
  PlusIcon,
  RefreshIcon,
  SignInIcon,
  UploadIcon,
  UserIcon,
  UserPlusIcon,
} from "./TerraIcons";
import ActivityCalendar from "./ActivityCalendar";
import { EarthdataTokenCard } from "./EarthdataTokenCard";
import { BrowserOpenURL } from "../wailsjs/runtime/runtime";
import { SCENES } from "./profileCoverScenes";

type AccountInfo = main.AccountInfo;
type AccountAction = () => Promise<AccountInfo>;
type RunAccountAction = (action: AccountAction) => Promise<void>;

const rasterFormats = "image/png,image/jpeg,image/webp,image/gif";
const pictures = [
  { kind: "photo", label: "Profile photo", field: "avatarUri", accept: rasterFormats, maxBytes: 2_500_000 },
  { kind: "cover", label: "Cover image", field: "coverUri", accept: rasterFormats, maxBytes: 4_000_000 },
  { kind: "badge", label: "Institution badge", field: "badgeUri", accept: rasterFormats + ",image/svg+xml", maxBytes: 2_000_000 },
] as const;

type Picture = (typeof pictures)[number];

const CARD_RADIUS = 9;
const COS = 0.5;
const SIN = Math.sqrt(3) / 2;

function n(value: number): number {
  return Number(value.toFixed(2));
}

// The TERRA tab: the page ground rises into the picture's foot at the left,
// with a 60-degree side, a convex corner and a fillet at the foot.
function risingTab(width: number, rise: number): { d: string; total: number; height: number } {
  const radius = CARD_RADIUS;
  const fillet = 0.32 * rise;
  const corner = 0.28 * rise;
  const run = rise / Math.tan(Math.PI / 3);
  const foot = radius + rise;
  const root = width + run;
  const total = root + fillet;
  const d = [
    `M0 ${n(foot)} V0 A${radius} ${radius} 0 0 0 ${radius} ${radius} H${n(Math.max(radius, width - corner))}`,
    `Q${n(width)} ${radius} ${n(width + corner * COS)} ${n(radius + corner * SIN)}`,
    `L${n(root - fillet * COS)} ${n(foot - fillet * SIN)}`,
    `Q${n(root)} ${n(foot)} ${n(total)} ${n(foot)} Z`,
  ].join(" ");
  return { d, total: n(total), height: n(foot) };
}

function AvatarImage({ src, initials }: { src: string; initials: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <span>{initials}</span> : <img src={src} alt="" onError={() => setFailed(true)} />;
}

function AccountAvatar({ account }: { account: AccountInfo | null }) {
  if (!account?.signedIn) {
    return <UserIcon />;
  }
  const initials = account.displayName.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase()).join("") || "?";
  return account.avatarUri
    ? <AvatarImage key={account.avatarUri} src={account.avatarUri} initials={initials} />
    : <span>{initials}</span>;
}

function imageData(file: File, picture: Picture): Promise<string> {
  if (!picture.accept.split(",").includes(file.type)) {
    const formats = picture.kind === "badge" ? "PNG, JPEG, WebP, GIF or SVG" : "PNG, JPEG, WebP or GIF";
    throw new Error(`Choose a ${formats} image.`);
  }
  if (file.size > picture.maxBytes) {
    throw new Error(`Choose an image up to ${picture.maxBytes / 1_000_000} MB.`);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.onload = () => {
      const src = String(reader.result);
      const image = new Image();
      image.onerror = () => reject(new Error("Could not open the selected image."));
      image.onload = () => resolve(src);
      image.src = src;
    };
    reader.readAsDataURL(file);
  });
}

type Feedback = { area: string; message: string; error?: boolean };

function FeedbackMessage({ feedback, area }: { feedback: Feedback | null; area: string }) {
  return (
    <span className="profile-feedback" aria-live="polite">
      {feedback?.area === area && (
        <span className={feedback.error ? "profile-feedback--error" : undefined}>
          {feedback.message}
        </span>
      )}
    </span>
  );
}

type ProfileAction = (area: string, action: AccountAction, success?: string) => Promise<boolean>;
type FormState = { busy: boolean; feedback: Feedback | null; perform: ProfileAction };

function AuthForm({ busy, feedback, perform }: FormState) {
  const [registering, setRegistering] = useState(false);
  const area = registering ? "register" : "sign-in";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const name = String(data.get("displayName") ?? "").trim();
    void perform(area, () => {
      if (!registering) {
        return SignIn(email, password);
      }
      if (!name) {
        throw new Error("Enter your display name.");
      }
      if (new TextEncoder().encode(password).length > 72) {
        throw new Error("Use a password up to 72 bytes.");
      }
      return RegisterAccount(email, password, name);
    });
  }

  return (
    <section className="profile-auth" aria-labelledby="profile-auth-title">
      <header>
        <h3 id="profile-auth-title">{registering ? "Create your TERRA account" : "Sign in to TERRA"}</h3>
        <p>Use one account for TERRA Earth Observation and TERRA Ground Truth on this device.</p>
      </header>
      <form key={String(registering)} onSubmit={submit}>
        <fieldset disabled={busy} className="profile-fields">
          {registering && (
            <label className="profile-field">
              Display name
              <input name="displayName" autoComplete="name" required />
            </label>
          )}
          <label className="profile-field">
            Email
            <input
              name="email"
              type={registering ? "email" : "text"}
              inputMode="email"
              autoComplete={registering ? "email" : "username"}
              required
            />
          </label>
          <label className="profile-field">
            Password
            <input
              name="password"
              type="password"
              autoComplete={registering ? "new-password" : "current-password"}
              required
              minLength={registering ? 6 : undefined}
            />
            {registering && <small>Use at least 6 characters.</small>}
          </label>
          <button className="button button--primary" type="submit">
            {registering ? <UserPlusIcon /> : <SignInIcon />}
            {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}
          </button>
        </fieldset>
      </form>
      <FeedbackMessage feedback={feedback} area={area} />
      <div className="profile-auth__switch">
        <span>{registering ? "Already have an account?" : "New to TERRA?"}</span>
        <button
          className="button button--quiet"
          type="button"
          disabled={busy}
          onClick={() => setRegistering(!registering)}
        >
          {registering ? <SignInIcon /> : <UserPlusIcon />}
          {registering ? "Sign in instead" : "Create an account"}
        </button>
      </div>
    </section>
  );
}

const UPLOADED_COVER = "upload";
const DEFAULT_COVER = SCENES[SCENES.length - 1];

function readCoverChoice(accountId: string): string | null {
  try {
    return localStorage.getItem(`profile-cover:${accountId}`);
  } catch {
    return null;
  }
}

function CoverMenu({ current, hasUpload, busy, onChoose, onUpload, onRemove }: {
  current: string;
  hasUpload: boolean;
  busy: boolean;
  onChoose: (choice: string) => void;
  onUpload: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = trigger.current;
    const panel = menu.current;
    if (!anchor || !panel) return;

    const position = () => {
      const rect = anchor.getBoundingClientRect();
      const edge = 6;
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      const below = rect.bottom + 3;
      const above = rect.top - height - 3;
      const top = below + height > window.innerHeight - edge && above >= edge ? above : below;
      panel.style.left = `${Math.max(edge, Math.min(rect.right - width, window.innerWidth - width - edge))}px`;
      panel.style.top = `${Math.max(edge, Math.min(top, window.innerHeight - height - edge))}px`;
    };

    position();
    panel.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, hasUpload]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node &&
          !trigger.current?.contains(event.target) && !menu.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", dismiss, true);
    return () => window.removeEventListener("pointerdown", dismiss, true);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    event.stopPropagation();
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      close();
      return;
    }
    if (!["Home", "End", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)'));
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === "ArrowUp" ? -1 : 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (currentIndex + step + items.length) % items.length;
    event.preventDefault();
    items[next]?.focus();
  }

  const choices = [
    ...(hasUpload ? [{ id: UPLOADED_COVER, place: "Your picture" }] : []),
    ...SCENES,
  ];

  return (
    <>
      <button
        ref={trigger}
        className="profile-banner__cover-button profile-banner__chip"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-disabled={busy || undefined}
        onClick={() => { if (!busy) setOpen(!open); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !busy) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <ImageIcon /> Change cover
      </button>
      {open && createPortal(
        <div ref={menu} id={menuId} className="profile-cover-menu" role="menu" aria-label="Cover"
          onKeyDown={navigate}>
          <div role="group" aria-label="Cover choices">
            <p className="profile-cover-menu__label" aria-hidden="true">Cover</p>
            {choices.map(({ id, place }) => (
              <button key={id} type="button" role="menuitemradio" aria-checked={current === id}
                tabIndex={-1} onClick={() => { close(); onChoose(id); }}>
                <span className="profile-cover-menu__mark" aria-hidden="true">
                  {current === id && <CheckIcon />}
                </span>
                {place}
              </button>
            ))}
          </div>
          <div className="profile-cover-menu__rule" role="separator" />
          <button type="button" role="menuitem" tabIndex={-1} disabled={busy}
            onClick={() => { close(); onUpload(); }}>
            <UploadIcon /> {hasUpload ? "Replace your picture…" : "Upload a picture…"}
          </button>
          {hasUpload && (
            <button type="button" role="menuitem" tabIndex={-1} disabled={busy}
              onClick={() => { close(); onRemove(); }}>
              <DeleteIcon /> Remove your picture
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

function RemovePicture({ label, busy, onClick }: { label: string; busy: boolean; onClick: () => void }) {
  return (
    <button type="button" className="profile-picture__remove" aria-label={label} title={label}
      disabled={busy} onClick={onClick}>
      <CloseIcon />
    </button>
  );
}

function ProfileBanner({ account, busy, feedback, perform }: FormState & { account: AccountInfo }) {
  const [coverChoice, setCoverChoice] = useState(() => readCoverChoice(account.id));
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const nameButton = useRef<HTMLButtonElement>(null);
  const identity = useRef<HTMLDivElement>(null);
  const inputs = useRef<Partial<Record<Picture["kind"], HTMLInputElement>>>({});
  const [tab, setTab] = useState<{ d: string; total: number; height: number; width: number; rise: number } | null>(null);
  const displayName = account.displayName || "TERRA user";

  useLayoutEffect(() => {
    const element = identity.current;
    if (!element) return;
    const measure = () => {
      const width = element.offsetWidth;
      const rise = element.offsetHeight;
      setTab((previous) => (
        previous && previous.width === width && previous.rise === rise
          ? previous
          : { ...risingTab(width, rise), width, rise }
      ));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function chooseCover(choice: string) {
    setCoverChoice(choice);
    try {
      localStorage.setItem(`profile-cover:${account.id}`, choice);
    } catch {
      // The selection remains in effect while the profile is open.
    }
  }

  function pickPicture(kind: Picture["kind"]) {
    inputs.current[kind]?.click();
  }

  function removePicture(kind: Picture["kind"], label: string) {
    void perform("pictures", () => SetProfilePicture(account.id, kind, ""), `${label} removed.`);
  }

  function closeNameEditor() {
    setNameDraft(null);
    requestAnimationFrame(() => nameButton.current?.focus({ preventScroll: true }));
  }

  async function saveName() {
    const name = nameDraft?.trim();
    if (!name || busy) return;
    if (name === account.displayName || await perform("details", () => SetDisplayName(account.id, name))) {
      closeNameEditor();
    }
  }

  function editNameOnKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.stopPropagation();
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (busy) return;
    if (event.key === "Enter") void saveName();
    else closeNameEditor();
  }

  const selectedScene = SCENES.find(({ id }) => id === coverChoice);
  const ownCover = selectedScene ? "" : account.coverUri;
  const scene = ownCover ? null : selectedScene ?? DEFAULT_COVER;

  return (
    <section className="profile-identity" aria-label={displayName}>
      <div className="profile-banner">
        <img className="profile-banner__image" src={scene?.image ?? ownCover} alt="" draggable={false}
          decoding="async" style={{ objectPosition: scene?.focus }} />
        {scene && (
          <button className="profile-banner__credit profile-banner__chip" type="button"
            title={`${scene.place}: ${scene.subject}. Open the source`}
            onClick={() => BrowserOpenURL(scene.source)}>
            <strong>{scene.place}</strong> · {scene.credit}
          </button>
        )}
        {tab && (
          <svg className="profile-banner__tab" width={tab.total} height={tab.height}
            viewBox={`0 0 ${tab.total} ${tab.height}`} aria-hidden="true">
            <path d={tab.d} />
          </svg>
        )}
        <div ref={identity} className="profile-identity__body">
          <div className="profile-picture profile-picture--avatar">
            <button className="profile-identity__avatar" type="button" aria-label="Change profile photo"
              title="Change profile photo" disabled={busy} onClick={() => pickPicture("photo")}>
              <span className="profile-picture__portrait" aria-hidden="true"><AccountAvatar account={account} /></span>
              <span className="profile-picture__overlay"><CameraIcon /></span>
            </button>
            {account.avatarUri && (
              <RemovePicture label="Remove profile photo" busy={busy}
                onClick={() => removePicture("photo", "Profile photo")} />
            )}
          </div>
          <div className="profile-identity__details">
            {account.badgeUri ? (
              <div className="profile-picture profile-picture--badge">
                <button className="profile-identity__badge" type="button" aria-label="Change institution badge"
                  title="Change institution badge" disabled={busy} onClick={() => pickPicture("badge")}>
                  <img src={account.badgeUri} alt="" draggable={false} />
                  <span className="profile-picture__overlay"><UploadIcon /></span>
                </button>
                <RemovePicture label="Remove institution badge" busy={busy}
                  onClick={() => removePicture("badge", "Institution badge")} />
              </div>
            ) : (
              <div className="profile-identity__eyebrow">
                <span>Profile</span>
                <button className="profile-identity__add-badge" type="button"
                  aria-label="Add institution badge" disabled={busy} onClick={() => pickPicture("badge")}>
                  <PlusIcon /> Institution badge
                </button>
              </div>
            )}
            {nameDraft === null ? (
              <h2 className="profile-identity__name">
                <button ref={nameButton} className="profile-name-trigger" type="button" title="Edit display name"
                  disabled={busy} onClick={() => setNameDraft(account.displayName)}>
                  {displayName}
                </button>
              </h2>
            ) : (
              <div className="profile-identity__name profile-name-editor">
                <span aria-hidden="true">{displayName}</span>
                <input aria-label="Display name" autoComplete="name" autoFocus readOnly={busy}
                  value={nameDraft} onChange={(event) => setNameDraft(event.target.value)}
                  onKeyDown={editNameOnKey} />
              </div>
            )}
            <p className="profile-identity__email" title={account.email}>{account.email}</p>
          </div>
        </div>
        <CoverMenu
          current={scene?.id ?? UPLOADED_COVER}
          hasUpload={Boolean(account.coverUri)}
          busy={busy}
          onChoose={chooseCover}
          onUpload={() => pickPicture("cover")}
          onRemove={() => removePicture("cover", "Cover image")}
        />
      </div>
      <div className="profile-banner__status">
        <FeedbackMessage feedback={feedback} area="pictures" />
        <FeedbackMessage feedback={feedback} area="details" />
      </div>
      {pictures.map((picture) => (
        <input
          key={picture.kind}
          ref={(element) => { inputs.current[picture.kind] = element ?? undefined; }}
          type="file"
          accept={picture.accept}
          aria-label={picture.label}
          hidden
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            const saved = await perform("pictures",
              async () => SetProfilePicture(account.id, picture.kind, await imageData(file, picture)),
              `${picture.label} updated.`);
            if (saved && picture.kind === "cover") chooseCover(UPLOADED_COVER);
          }}
        />
      ))}
    </section>
  );
}

export default function ProfilePage({
  account, busy, appNames, onRetry, runAccountAction,
}: {
  account: AccountInfo | null;
  busy: boolean;
  appNames: Record<string, string>;
  onRetry: () => void;
  runAccountAction: RunAccountAction;
}) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const perform: ProfileAction = async (area, action, success) => {
    setFeedback({ area, message: "Working…" });
    try {
      await runAccountAction(action);
      setFeedback(success ? { area, message: success } : null);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : typeof error === "string" ? error : "Could not update your account.";
      setFeedback({ area, message, error: true });
      return false;
    }
  };

  return (
    <main className="profile-page" aria-label="Profile">
      {account === null ? (
        <div className="loading" role="status"><span className="spinner" /> Reading your TERRA account…</div>
      ) : account.error ? (
        <div className="alert" role="alert">
          <span className="alert__text">Could not read your TERRA account. {account.error}</span>
          <button className="button button--ghost" type="button" onClick={onRetry}><RefreshIcon /> Try again</button>
        </div>
      ) : account.signedIn ? (
        <div key={account.id}>
          <ProfileBanner {...{ account, busy, feedback, perform }} />
          <div className="profile-sections">
            <ActivityCalendar accountId={account.id} appNames={appNames} />
            <EarthdataTokenCard accountId={account.id} />
          </div>
        </div>
      ) : (
        <AuthForm {...{ busy, feedback, perform }} />
      )}
    </main>
  );
}
