// Secure Embed token handling in the browser, for the page inside the block.
//
// Works with any framework. It takes the token out of the link, keeps it in
// memory only, sends it with each data request, and asks Journeybee for a new
// one before it runs out (a token lasts 2 minutes).
//
// The browser never decides anything: your server checks the token every time
// (see secure-embed-backend.ts). No cookies are used, because browsers often
// block them inside an embedded page.

const REFRESH_MESSAGE = "journeybee:secure-embed:refresh";
const TOKEN_MESSAGE = "journeybee:secure-embed:token";

const REFRESH_AFTER_MS = 75_000;
const RETRY_AFTER_MS = 15_000;
// Journeybee sends no reply when it can't make a token, so stop waiting.
const REPLY_TIMEOUT_MS = 5_000;

const isTokenMessage = (data: unknown): data is { token: string } =>
  typeof data === "object" &&
  data !== null &&
  "type" in data &&
  data.type === TOKEN_MESSAGE &&
  "token" in data &&
  typeof data.token === "string";

/** Reads the token from the link and removes it from the address. */
export const takeTokenFromUrl = (): string | null => {
  const url = new URL(window.location.href);
  const token = url.searchParams.get("jb_token");
  url.searchParams.delete("jb_token");
  window.history.replaceState(null, "", url);
  return token;
};

export const createSecureEmbedSession = ({
  frameOrigins,
  initialToken,
  onToken,
}: {
  /** The exact origins allowed to frame your page, from your own settings. */
  frameOrigins: string[];
  initialToken: string | null;
  /**
   * Called when a new token arrives on its own, not when `fetch` below asked for
   * it. If your page shows an error, load the data again here: just after a key
   * rotation your server can refuse good tokens for a few seconds.
   */
  onToken?: () => void;
}) => {
  let token = initialToken;
  let pending: Promise<boolean> | null = null;
  let settle: ((received: boolean) => void) | null = null;
  let refreshTimer: number | undefined;
  let isDestroyed = false;

  const scheduleRefresh = (delay: number) => {
    window.clearTimeout(refreshTimer);
    if (isDestroyed) return;
    refreshTimer = window.setTimeout(async () => {
      if (await requestToken()) onToken?.();
    }, delay);
  };

  /** Asks the page around this one for a new token. True once one has arrived. */
  const requestToken = (): Promise<boolean> => {
    // Not inside a frame, so there is nobody to ask.
    if (isDestroyed || window.parent === window) return Promise.resolve(false);
    pending ??= new Promise<boolean>((resolve) => {
      const timeout = window.setTimeout(() => settle?.(false), REPLY_TIMEOUT_MS);
      settle = (received) => {
        window.clearTimeout(timeout);
        settle = null;
        pending = null;
        scheduleRefresh(received ? REFRESH_AFTER_MS : RETRY_AFTER_MS);
        resolve(received);
      };
      // The browser doesn't say which allowed site is around this page, so ask
      // each one by name. It delivers only the message whose origin matches and
      // logs a harmless warning for the others. Never use "*" here.
      for (const origin of frameOrigins) {
        window.parent.postMessage({ type: REFRESH_MESSAGE }, origin);
      }
    });
    return pending;
  };

  const onMessage = (event: MessageEvent<unknown>) => {
    // Any window can send this page a message. Accept only the page around this
    // one, and only on an allowed origin.
    if (event.source !== window.parent) return;
    if (!frameOrigins.includes(event.origin)) return;
    if (!isTokenMessage(event.data)) return;
    token = event.data.token;
    if (settle) {
      settle(true);
      return;
    }
    // A reply that came after we stopped waiting for it.
    scheduleRefresh(REFRESH_AFTER_MS);
    onToken?.();
  };
  window.addEventListener("message", onMessage);
  if (token) scheduleRefresh(REFRESH_AFTER_MS);

  return {
    /**
     * Loads data from YOUR OWN server with the token. Tries once more with a
     * new token when the server refuses the current one. Null when there is no
     * token to send.
     */
    fetch: async (path: string): Promise<Response | null> => {
      const send = () =>
        fetch(path, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          credentials: "omit",
        });
      if (!token && !(await requestToken())) return null;
      const response = await send();
      if (response.status !== 401) return response;
      if (!(await requestToken())) return response;
      const retried = await send();
      // Refused again. Get the next token soon, so onToken can try once more.
      if (retried.status === 401) scheduleRefresh(RETRY_AFTER_MS);
      return retried;
    },
    destroy: () => {
      isDestroyed = true;
      window.removeEventListener("message", onMessage);
      window.clearTimeout(refreshTimer);
      settle?.(false);
      token = null;
    },
  };
};

// Example:
//
//   const session = createSecureEmbedSession({
//     frameOrigins: ["https://partners.example.com", "https://app.journeybee.io"],
//     initialToken: takeTokenFromUrl(),
//     onToken: () => {
//       if (isShowingNotAvailable) void load();
//     },
//   });
//   let isShowingNotAvailable = false;
//   const load = async () => {
//     const response = await session.fetch("/api/partner-data");
//     isShowingNotAvailable = !response?.ok;
//     if (response?.ok) render(await response.json());
//     else showNotAvailable();
//   };
//   void load();
