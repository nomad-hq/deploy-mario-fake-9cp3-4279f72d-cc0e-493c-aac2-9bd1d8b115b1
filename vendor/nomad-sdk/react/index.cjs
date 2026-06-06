"use strict";
"use client";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/react/index.ts
var react_exports = {};
__export(react_exports, {
  NomadOAuthCallback: () => NomadOAuthCallback,
  NomadProvider: () => NomadProvider,
  NomadSignIn: () => NomadSignIn,
  NomadSignUp: () => NomadSignUp,
  NomadVerifyEmail: () => NomadVerifyEmail,
  useNomadAuth: () => useNomadAuth,
  useNomadConfig: () => useNomadConfig
});
module.exports = __toCommonJS(react_exports);

// src/react/provider.tsx
var import_react = require("react");

// src/errors.ts
var NomadError = class extends Error {
  constructor(message, code, status, details) {
    super(message);
    this.name = "NomadError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
};

// src/auth.ts
function createAuth({ projectId, baseUrl, storage }) {
  async function request(path, init = {}) {
    const headers = {
      "Content-Type": "application/json",
      "X-Nomad-Project-Id": projectId,
      ...init.headers
    };
    if (init.auth) {
      const token = storage.getSession()?.token;
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }
    let res;
    try {
      res = await fetch(`${baseUrl}${path}`, { ...init, headers });
    } catch {
      throw new NomadError("Could not reach Nomad", "NETWORK_ERROR");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new NomadError(
        data.error ?? `Request failed (${res.status})`,
        data.code ?? "UNKNOWN",
        res.status,
        data
      );
    }
    return data;
  }
  function startOAuth(provider, options) {
    if (typeof window === "undefined") {
      throw new NomadError(
        "OAuth sign-in must run in a browser",
        "INVALID_INPUT"
      );
    }
    const redirectTo = options?.redirectTo ?? `${window.location.origin}/oauth-callback`;
    const url = `${baseUrl}/api/sdk/v1/auth/oauth/${provider}/init?projectId=${encodeURIComponent(projectId)}&redirectTo=${encodeURIComponent(redirectTo)}`;
    window.location.href = url;
  }
  return {
    async signUp(input) {
      const data = await request("/api/sdk/v1/auth/signup", {
        method: "POST",
        body: JSON.stringify(input)
      });
      storage.setSession({ token: data.token, user: data.user });
      return data;
    },
    async signIn(input) {
      const data = await request("/api/sdk/v1/auth/signin", {
        method: "POST",
        body: JSON.stringify(input)
      });
      storage.setSession({ token: data.token, user: data.user });
      return data;
    },
    async signOut() {
      if (storage.getSession()?.token) {
        try {
          await request("/api/sdk/v1/auth/signout", {
            method: "POST",
            auth: true
          });
        } catch {
        }
      }
      storage.clearSession();
    },
    async getCurrentUser() {
      const session = storage.getSession();
      if (!session?.token) return null;
      try {
        const data = await request(
          "/api/sdk/v1/auth/me",
          { method: "GET", auth: true }
        );
        storage.setSession({ token: session.token, user: data.user });
        return data.user;
      } catch (error) {
        if (error instanceof NomadError && error.status === 401) {
          storage.clearSession();
          return null;
        }
        throw error;
      }
    },
    isSignedIn() {
      return Boolean(storage.getSession()?.token);
    },
    async sendEmailVerification(input) {
      const email = input?.email ?? storage.getSession()?.user?.email;
      if (!email) {
        throw new NomadError(
          "No email provided and no signed-in user",
          "INVALID_INPUT"
        );
      }
      return request("/api/sdk/v1/auth/send-verification", {
        method: "POST",
        body: JSON.stringify({ email })
      });
    },
    async resendVerificationEmail(input) {
      const email = input?.email ?? storage.getSession()?.user?.email;
      const hasToken = Boolean(storage.getSession()?.token);
      if (!email && !hasToken) {
        throw new NomadError(
          "No email provided and no signed-in user",
          "INVALID_INPUT"
        );
      }
      return request("/api/sdk/v1/auth/resend-verification", {
        method: "POST",
        auth: true,
        body: JSON.stringify(email ? { email } : {})
      });
    },
    async requestPasswordReset(input) {
      return request(
        "/api/sdk/v1/auth/request-password-reset",
        { method: "POST", body: JSON.stringify(input) }
      );
    },
    async resetPassword(input) {
      return request(
        "/api/sdk/v1/auth/reset-password",
        { method: "POST", body: JSON.stringify(input) }
      );
    },
    signInWithGoogle(options) {
      startOAuth("google", options);
    },
    signInWithGitHub(options) {
      startOAuth("github", options);
    },
    handleOAuthCallback() {
      if (typeof window === "undefined") return { token: null };
      const params = new URLSearchParams(window.location.search);
      const token = params.get("nomad_token");
      if (!token) return { token: null };
      storage.setSession({ token });
      params.delete("nomad_token");
      params.delete("nomad_error");
      const query = params.toString();
      window.history.replaceState(
        {},
        "",
        window.location.pathname + (query ? `?${query}` : "")
      );
      return { token };
    }
  };
}

// src/storage.ts
function createStorage(projectId) {
  const key = `nomad:auth:${projectId}`;
  let ls;
  try {
    const candidate = globalThis.localStorage;
    if (candidate) {
      candidate.getItem(key);
      ls = candidate;
    }
  } catch {
    ls = void 0;
  }
  if (ls) {
    return {
      getSession() {
        try {
          const raw = ls.getItem(key);
          return raw ? JSON.parse(raw) : null;
        } catch {
          return null;
        }
      },
      setSession(session) {
        ls.setItem(key, JSON.stringify(session));
      },
      clearSession() {
        ls.removeItem(key);
      }
    };
  }
  let memory = null;
  return {
    getSession() {
      return memory;
    },
    setSession(session) {
      memory = session;
    },
    clearSession() {
      memory = null;
    }
  };
}

// src/client.ts
var DEFAULT_BASE_URL = "https://nomad.red";
function createNomadClient(config) {
  const projectId = config.projectId;
  const baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  const storage = config.storage ?? createStorage(projectId);
  return {
    projectId,
    auth: createAuth({ projectId, baseUrl, storage })
  };
}
var env = globalThis.process?.env ?? {};
var nomad = createNomadClient({
  projectId: env.NOMAD_PROJECT_ID ?? "",
  baseUrl: env.NOMAD_API_URL ?? DEFAULT_BASE_URL
});

// src/react/provider.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var NomadContext = (0, import_react.createContext)(null);
function NomadProvider({
  projectId,
  baseUrl = "https://nomad.red",
  children
}) {
  const value = (0, import_react.useMemo)(
    () => ({ client: createNomadClient({ projectId, baseUrl }), projectId, baseUrl }),
    [projectId, baseUrl]
  );
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NomadContext.Provider, { value, children });
}
function useNomadClient() {
  const ctx = (0, import_react.useContext)(NomadContext);
  const envProjectId = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_NOMAD_PROJECT_ID : void 0;
  const envBaseUrl = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_NOMAD_BASE_URL : void 0;
  return (0, import_react.useMemo)(() => {
    if (ctx) {
      return { client: ctx.client, projectId: ctx.projectId, baseUrl: ctx.baseUrl, error: null };
    }
    const projectId = envProjectId;
    const baseUrl = envBaseUrl ?? "https://nomad.red";
    if (!projectId) {
      return {
        client: null,
        projectId: null,
        baseUrl,
        error: "NEXT_PUBLIC_NOMAD_PROJECT_ID is required"
      };
    }
    return { client: createNomadClient({ projectId, baseUrl }), projectId, baseUrl, error: null };
  }, [ctx, envProjectId, envBaseUrl]);
}

// src/react/use-nomad-auth.ts
var import_react2 = require("react");
function useNomadAuth() {
  const { client } = useNomadClient();
  const [user, setUser] = (0, import_react2.useState)(null);
  const [loading, setLoading] = (0, import_react2.useState)(true);
  const [error, setError] = (0, import_react2.useState)(null);
  const refresh = (0, import_react2.useCallback)(async () => {
    if (!client) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setUser(await client.auth.getCurrentUser());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load user");
    } finally {
      setLoading(false);
    }
  }, [client]);
  (0, import_react2.useEffect)(() => {
    void refresh();
    if (typeof window === "undefined") return;
    const onStorage = () => void refresh();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);
  const signOut = (0, import_react2.useCallback)(async () => {
    if (client) await client.auth.signOut();
    setUser(null);
  }, [client]);
  return { user, loading, error, refresh, signOut };
}

// src/react/use-nomad-config.ts
var import_react3 = require("react");
var DEFAULTS = {
  emailPassword: true,
  google: true,
  github: true,
  magicLinks: false,
  twoFactor: false
};
var cache = /* @__PURE__ */ new Map();
var TTL = 6e4;
function useNomadConfig() {
  const { projectId, baseUrl, error: clientError } = useNomadClient();
  const key = projectId ? `${baseUrl}::${projectId}` : null;
  const cached = key ? cache.get(key) : void 0;
  const [state, setState] = (0, import_react3.useState)(
    () => cached ? { projectName: cached.projectName, methods: cached.methods, loading: false, error: null } : { projectName: null, methods: null, loading: Boolean(projectId), error: clientError }
  );
  (0, import_react3.useEffect)(() => {
    if (!projectId || !key) {
      setState({ projectName: null, methods: null, loading: false, error: clientError });
      return;
    }
    const hit = cache.get(key);
    if (hit && Date.now() - hit.ts < TTL) {
      setState({ projectName: hit.projectName, methods: hit.methods, loading: false, error: null });
      return;
    }
    let active = true;
    setState((s) => ({ ...s, loading: true }));
    (async () => {
      try {
        const res = await fetch(
          `${baseUrl}/api/sdk/v1/auth/config?projectId=${encodeURIComponent(projectId)}`,
          { headers: { "X-Nomad-Project-Id": projectId } }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Failed to load config");
        const methods = { ...DEFAULTS, ...data.methods };
        cache.set(key, { projectName: data.projectName ?? null, methods, ts: Date.now() });
        if (active) {
          setState({ projectName: data.projectName ?? null, methods, loading: false, error: null });
        }
      } catch (e) {
        if (active) {
          setState({
            projectName: null,
            methods: null,
            loading: false,
            error: e instanceof Error ? e.message : "Failed to load config"
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [projectId, baseUrl, key, clientError]);
  return state;
}

// src/react/sign-in.tsx
var import_react4 = require("react");

// src/react/cookie.ts
var COOKIE = "nomad_token";
function setTokenCookie(token) {
  if (typeof document === "undefined") return;
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${COOKIE}=${token}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax${secure}`;
}
function clearTokenCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE}=; path=/; max-age=0`;
}

// src/react/ui.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function resolveAppearance(a) {
  return {
    primary: a?.primaryColor ?? "#18181b",
    radius: a?.borderRadius ?? "8px"
  };
}
var font = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
function Screen({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "div",
    {
      style: {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f4f4f5",
        padding: "24px",
        fontFamily: font
      },
      children
    }
  );
}
function Card({
  children,
  radius
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "div",
    {
      style: {
        width: "100%",
        maxWidth: "400px",
        background: "#ffffff",
        border: "1px solid #e4e4e7",
        borderRadius: `calc(${radius} + 4px)`,
        boxShadow: "0 10px 30px -12px rgba(0,0,0,0.18)",
        padding: "32px",
        boxSizing: "border-box"
      },
      children
    }
  );
}
function Title({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "h1",
    {
      style: {
        margin: "0 0 24px",
        fontSize: "20px",
        fontWeight: 700,
        textAlign: "center",
        color: "#18181b"
      },
      children
    }
  );
}
function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
  primary,
  radius,
  type = "button"
}) {
  const base = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    width: "100%",
    padding: "12px 16px",
    fontSize: "14px",
    fontWeight: 600,
    fontFamily: font,
    borderRadius: radius,
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? 0.6 : 1,
    border: "1px solid transparent",
    boxSizing: "border-box"
  };
  const variants = {
    primary: { background: primary, color: "#ffffff" },
    dark: { background: "#18181b", color: "#ffffff" },
    outline: { background: "#ffffff", color: "#18181b", borderColor: "#e4e4e7" }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "button",
    {
      type,
      onClick,
      disabled,
      style: { ...base, ...variants[variant] },
      children
    }
  );
}
function Input(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "input",
    {
      type: props.type,
      value: props.value,
      placeholder: props.placeholder,
      autoComplete: props.autoComplete,
      disabled: props.disabled,
      onChange: (e) => props.onChange(e.target.value),
      style: {
        width: "100%",
        padding: "10px 12px",
        fontSize: "14px",
        fontFamily: font,
        color: "#18181b",
        background: "#ffffff",
        border: "1px solid #d4d4d8",
        borderRadius: props.radius,
        outline: "none",
        boxSizing: "border-box"
      }
    }
  );
}
function Separator() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "div",
    {
      style: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        margin: "20px 0"
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { height: "1px", flex: 1, background: "#e4e4e7" } }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: "12px", color: "#a1a1aa" }, children: "or" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { height: "1px", flex: 1, background: "#e4e4e7" } })
      ]
    }
  );
}
function ErrorText({ children }) {
  if (!children) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: { margin: "8px 0 0", fontSize: "13px", color: "#dc2626" }, children });
}
function MutedLink({ href, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { href, style: { color: "#18181b", textDecoration: "underline" }, children });
}
function Footer({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "p",
    {
      style: {
        margin: "20px 0 0",
        fontSize: "13px",
        textAlign: "center",
        color: "#71717a",
        fontFamily: font
      },
      children
    }
  );
}
function GitHubIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.04-.02-2.05-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.6-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.89-.01 3.29 0 .32.22.7.83.58A12.01 12.01 0 0 0 24 12.5C24 5.87 18.63.5 12 .5z" }) });
}
function GoogleIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: "16", height: "16", viewBox: "0 0 48 48", "aria-hidden": true, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: "#EA4335", d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: "#4285F4", d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: "#FBBC05", d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: "#34A853", d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" })
  ] });
}
function CenterMessage({
  title,
  body,
  tone = "muted"
}) {
  const color = tone === "error" ? "#dc2626" : tone === "success" ? "#16a34a" : "#71717a";
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { textAlign: "center", fontFamily: font }, children: [
    title && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { style: { margin: "0 0 8px", fontSize: "18px", fontWeight: 700, color: "#18181b" }, children: title }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: { margin: 0, fontSize: "14px", lineHeight: 1.6, color }, children: body })
  ] });
}

// src/react/sign-in.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var stack = { display: "flex", flexDirection: "column", gap: "12px" };
function NomadSignIn({
  signUpUrl = "/sign-up",
  afterSignInUrl = "/app",
  appearance
}) {
  const { client, error: clientError } = useNomadClient();
  const { methods, projectName, loading, error: configError } = useNomadConfig();
  const { primary, radius } = resolveAppearance(appearance);
  const [email, setEmail] = (0, import_react4.useState)("");
  const [password, setPassword] = (0, import_react4.useState)("");
  const [busy, setBusy] = (0, import_react4.useState)(null);
  const [formError, setFormError] = (0, import_react4.useState)("");
  if (clientError) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadSignIn: ${clientError}` }) });
  }
  if (loading || !methods) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CenterMessage, { tone: configError ? "error" : "muted", body: configError ?? "Loading\u2026" }) });
  }
  if (!methods.emailPassword && !methods.google && !methods.github) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CenterMessage, { tone: "error", title: "Sign-in unavailable", body: "No sign-in methods enabled. Contact the administrator." }) });
  }
  const showOAuth = methods.google || methods.github;
  async function onSubmit(e) {
    e.preventDefault();
    if (!client) return;
    setBusy("email");
    setFormError("");
    try {
      const { user, token } = await client.auth.signIn({ email, password });
      setTokenCookie(token);
      window.location.href = user.emailVerified ? afterSignInUrl : "/verify-email";
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Sign in failed");
      setBusy(null);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Card, { radius, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Title, { children: [
      "Sign in",
      projectName ? ` to ${projectName}` : ""
    ] }),
    showOAuth && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: stack, children: [
      methods.github && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Button,
        {
          variant: "dark",
          radius,
          primary,
          disabled: busy !== null,
          onClick: () => {
            setBusy("github");
            client?.auth.signInWithGitHub();
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(GitHubIcon, {}),
            " Continue with GitHub"
          ]
        }
      ),
      methods.google && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Button,
        {
          variant: "outline",
          radius,
          primary,
          disabled: busy !== null,
          onClick: () => {
            setBusy("google");
            client?.auth.signInWithGoogle();
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(GoogleIcon, {}),
            " Continue with Google"
          ]
        }
      )
    ] }),
    showOAuth && methods.emailPassword && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Separator, {}),
    methods.emailPassword && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("form", { onSubmit, style: stack, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Input, { type: "email", value: email, onChange: setEmail, placeholder: "Email", autoComplete: "email", radius, disabled: busy !== null }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Input, { type: "password", value: password, onChange: setPassword, placeholder: "Password", autoComplete: "current-password", radius, disabled: busy !== null }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { type: "submit", variant: "primary", radius, primary, disabled: busy !== null, children: busy === "email" ? "Signing in\u2026" : "Continue" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: { textAlign: "center" }, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("a", { href: "/reset-password", style: { fontSize: "13px", color: "#71717a", textDecoration: "underline" }, children: "Forgot password?" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ErrorText, { children: formError }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Footer, { children: [
      "Don't have an account? ",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MutedLink, { href: signUpUrl, children: "Sign up" })
    ] })
  ] }) });
}

// src/react/sign-up.tsx
var import_react5 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
var stack2 = { display: "flex", flexDirection: "column", gap: "12px" };
function NomadSignUp({
  signInUrl = "/sign-in",
  afterSignUpUrl = "/verify-email",
  appearance
}) {
  const { client, error: clientError } = useNomadClient();
  const { methods, projectName, loading, error: configError } = useNomadConfig();
  const { primary, radius } = resolveAppearance(appearance);
  const [name, setName] = (0, import_react5.useState)("");
  const [email, setEmail] = (0, import_react5.useState)("");
  const [password, setPassword] = (0, import_react5.useState)("");
  const [busy, setBusy] = (0, import_react5.useState)(null);
  const [formError, setFormError] = (0, import_react5.useState)("");
  if (clientError) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadSignUp: ${clientError}` }) });
  }
  if (loading || !methods) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CenterMessage, { tone: configError ? "error" : "muted", body: configError ?? "Loading\u2026" }) });
  }
  if (!methods.emailPassword && !methods.google && !methods.github) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CenterMessage, { tone: "error", title: "Sign-up unavailable", body: "No sign-in methods enabled. Contact the administrator." }) });
  }
  const showOAuth = methods.google || methods.github;
  async function onSubmit(e) {
    e.preventDefault();
    if (!client) return;
    setBusy("email");
    setFormError("");
    try {
      const { token } = await client.auth.signUp({ email, password, name: name || void 0 });
      setTokenCookie(token);
      window.location.href = afterSignUpUrl;
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Sign up failed");
      setBusy(null);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Card, { radius, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Title, { children: [
      "Create your account",
      projectName ? ` \xB7 ${projectName}` : ""
    ] }),
    showOAuth && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: stack2, children: [
      methods.github && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Button, { variant: "dark", radius, primary, disabled: busy !== null, onClick: () => {
        setBusy("github");
        client?.auth.signInWithGitHub();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(GitHubIcon, {}),
        " Continue with GitHub"
      ] }),
      methods.google && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Button, { variant: "outline", radius, primary, disabled: busy !== null, onClick: () => {
        setBusy("google");
        client?.auth.signInWithGoogle();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(GoogleIcon, {}),
        " Continue with Google"
      ] })
    ] }),
    showOAuth && methods.emailPassword && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Separator, {}),
    methods.emailPassword && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("form", { onSubmit, style: stack2, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Input, { type: "text", value: name, onChange: setName, placeholder: "Name (optional)", autoComplete: "name", radius, disabled: busy !== null }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Input, { type: "email", value: email, onChange: setEmail, placeholder: "Email", autoComplete: "email", radius, disabled: busy !== null }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Input, { type: "password", value: password, onChange: setPassword, placeholder: "Password (min 8 characters)", autoComplete: "new-password", radius, disabled: busy !== null }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { type: "submit", variant: "primary", radius, primary, disabled: busy !== null, children: busy === "email" ? "Creating account\u2026" : "Continue" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ErrorText, { children: formError }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Footer, { children: [
      "Already have an account? ",
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(MutedLink, { href: signInUrl, children: "Sign in" })
    ] })
  ] }) });
}

// src/react/verify-email.tsx
var import_react6 = require("react");
var import_jsx_runtime5 = require("react/jsx-runtime");
function NomadVerifyEmail({
  afterVerifyUrl = "/app",
  appearance
}) {
  const { client, error: clientError } = useNomadClient();
  const { primary, radius } = resolveAppearance(appearance);
  const [email, setEmail] = (0, import_react6.useState)(null);
  const [checking, setChecking] = (0, import_react6.useState)(true);
  const [resending, setResending] = (0, import_react6.useState)(false);
  const [message, setMessage] = (0, import_react6.useState)("");
  (0, import_react6.useEffect)(() => {
    if (!client) {
      setChecking(false);
      return;
    }
    let active = true;
    void client.auth.getCurrentUser().then((u) => {
      if (!active) return;
      if (!u) {
        window.location.href = "/sign-in";
        return;
      }
      if (u.emailVerified) {
        window.location.href = afterVerifyUrl;
        return;
      }
      setEmail(u.email);
      setChecking(false);
    });
    const interval = setInterval(async () => {
      const u = await client.auth.getCurrentUser();
      if (u?.emailVerified) {
        clearInterval(interval);
        window.location.href = afterVerifyUrl;
      }
    }, 5e3);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [client, afterVerifyUrl]);
  if (clientError) {
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadVerifyEmail: ${clientError}` }) });
  }
  if (checking || !email) {
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CenterMessage, { body: "Loading\u2026" }) });
  }
  async function resend() {
    if (!client || !email) return;
    setResending(true);
    setMessage("");
    try {
      await client.auth.resendVerificationEmail({ email });
      setMessage("Verification email sent. Check your inbox.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed to resend");
    } finally {
      setResending(false);
    }
  }
  async function signOut() {
    if (client) await client.auth.signOut();
    clearTokenCookie();
    window.location.href = "/sign-in";
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Card, { radius, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Title, { children: "Verify your email" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { style: { textAlign: "center", color: "#52525b", fontSize: "14px", lineHeight: 1.6, margin: "0 0 24px" }, children: [
      "We sent a verification link to ",
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: email }),
      ". Click the link in the email to access your account."
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "primary", primary, radius, disabled: resending, onClick: resend, children: resending ? "Sending\u2026" : "Resend verification email" }),
    message && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { style: { textAlign: "center", fontSize: "13px", color: "#71717a", marginTop: "12px" }, children: message }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { style: { textAlign: "center", fontSize: "13px", color: "#a1a1aa", marginTop: "24px" }, children: [
      "Wrong email?",
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { onClick: signOut, style: { color: "#18181b", textDecoration: "underline", cursor: "pointer" }, children: "Sign out" })
    ] })
  ] }) });
}

// src/react/oauth-callback.tsx
var import_react7 = require("react");
var import_jsx_runtime6 = require("react/jsx-runtime");
function NomadOAuthCallback({
  afterCallbackUrl = "/app"
}) {
  const { client, error: clientError } = useNomadClient();
  const [status, setStatus] = (0, import_react7.useState)("loading");
  const [errorMsg, setErrorMsg] = (0, import_react7.useState)("");
  (0, import_react7.useEffect)(() => {
    if (!client) return;
    void (async () => {
      try {
        const { token } = client.auth.handleOAuthCallback();
        if (!token) {
          setStatus("error");
          setErrorMsg("No token received from the sign-in provider");
          setTimeout(() => {
            window.location.href = "/sign-in";
          }, 2e3);
          return;
        }
        setTokenCookie(token);
        const user = await client.auth.getCurrentUser();
        if (!user) {
          setStatus("error");
          setErrorMsg("Failed to load your account");
          return;
        }
        window.location.href = afterCallbackUrl;
      } catch (e) {
        setStatus("error");
        setErrorMsg(e instanceof Error ? e.message : "Sign-in failed");
      }
    })();
  }, [client, afterCallbackUrl]);
  if (clientError) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadOAuthCallback: ${clientError}` }) });
  }
  if (status === "error") {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CenterMessage, { tone: "error", body: errorMsg }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Screen, { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CenterMessage, { tone: "success", body: "Signing you in\u2026" }) });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  NomadOAuthCallback,
  NomadProvider,
  NomadSignIn,
  NomadSignUp,
  NomadVerifyEmail,
  useNomadAuth,
  useNomadConfig
});
