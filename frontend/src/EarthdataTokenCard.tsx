import { useEffect, useState } from "react";
import { ClearEarthdataToken, EarthdataTokenConfigured, SetEarthdataToken } from "../bindings/terra-launcher/app";

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function EarthdataTokenCard({ accountId }: { accountId: string }) {
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setConfigured(await EarthdataTokenConfigured(accountId));
    } catch (cause) {
      setError(message(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    EarthdataTokenConfigured(accountId)
      .then((value) => { if (active) setConfigured(value); })
      .catch((cause: unknown) => { if (active) setError(message(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accountId]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await SetEarthdataToken(accountId, token);
      setToken("");
      setReplacing(false);
      setConfigured(true);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await ClearEarthdataToken(accountId);
      setConfigured(false);
      setReplacing(false);
      setToken("");
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="activity-card earthdata-card" aria-labelledby="earthdata-title">
      <div className="earthdata-card__header">
        <h3 id="earthdata-title">NASA Earthdata token</h3>
        {!loading && (
          <span className={configured ? "status status--installed" : "status"}>
            <span className="status__dot" />
            {configured ? "Configured" : "Not configured"}
          </span>
        )}
      </div>
      <p>Used for GPM IMERG precipitation in TERRA Ground Truth. Earthdata user tokens expire after 60 days. The token is stored in this computer's system credential store and its value is never shown.</p>
      {loading ? <p role="status">Checking the credential store…</p> : (
        <>
          {error && <p className="profile-feedback--error" role="alert">{error}</p>}
          {error && <button className="button button--quiet button--small" type="button" disabled={busy} onClick={() => void refresh()}>Try again</button>}
          {configured && !replacing ? (
            <div className="earthdata-card__actions">
              <span className="earthdata-card__status">Token saved for this profile on this computer.</span>
              <button className="button button--quiet button--small" type="button" disabled={busy} onClick={() => setReplacing(true)}>Replace token</button>
              <button className="button button--danger-quiet button--small" type="button" disabled={busy} onClick={() => void remove()}>Remove</button>
            </div>
          ) : (
            <form className="earthdata-card__form" onSubmit={(event) => void save(event)}>
              <label className="profile-field">Earthdata user token
                <input type="password" autoComplete="new-password" spellCheck={false} value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste user token" disabled={busy} />
              </label>
              <button className="button button--primary button--small" type="submit" disabled={busy || !token.trim()}>{configured ? "Save replacement" : "Save token"}</button>
              {replacing && <button className="button button--quiet button--small" type="button" disabled={busy} onClick={() => { setToken(""); setReplacing(false); }}>Cancel</button>}
            </form>
          )}
        </>
      )}
    </section>
  );
}
