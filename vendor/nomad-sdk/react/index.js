"use client";
import {
  createNomadClient
} from "../chunk-26ERSILJ.js";

// src/react/provider.tsx
import {
  createContext,
  useContext,
  useMemo
} from "react";
import { jsx } from "react/jsx-runtime";
var NomadContext = createContext(null);
function NomadProvider({
  projectId,
  baseUrl = "https://nomad.red",
  children
}) {
  const value = useMemo(
    () => ({ client: createNomadClient({ projectId, baseUrl }), projectId, baseUrl }),
    [projectId, baseUrl]
  );
  return /* @__PURE__ */ jsx(NomadContext.Provider, { value, children });
}
function useNomadClient() {
  const ctx = useContext(NomadContext);
  const envProjectId = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_NOMAD_PROJECT_ID : void 0;
  const envBaseUrl = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_NOMAD_BASE_URL : void 0;
  return useMemo(() => {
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
import { useCallback, useEffect, useState } from "react";
function useNomadAuth() {
  const { client } = useNomadClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const refresh = useCallback(async () => {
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
  useEffect(() => {
    void refresh();
    if (typeof window === "undefined") return;
    const onStorage = () => void refresh();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);
  const signOut = useCallback(async () => {
    if (client) await client.auth.signOut();
    setUser(null);
  }, [client]);
  return { user, loading, error, refresh, signOut };
}

// src/react/use-nomad-config.ts
import { useEffect as useEffect2, useState as useState2 } from "react";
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
  const [state, setState] = useState2(
    () => cached ? { projectName: cached.projectName, methods: cached.methods, loading: false, error: null } : { projectName: null, methods: null, loading: Boolean(projectId), error: clientError }
  );
  useEffect2(() => {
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
import { useState as useState3 } from "react";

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
import { jsx as jsx2, jsxs } from "react/jsx-runtime";
function resolveAppearance(a) {
  return {
    primary: a?.primaryColor ?? "#18181b",
    radius: a?.borderRadius ?? "8px"
  };
}
var font = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
function Screen({ children }) {
  return /* @__PURE__ */ jsx2(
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
  return /* @__PURE__ */ jsx2(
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
  return /* @__PURE__ */ jsx2(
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
  return /* @__PURE__ */ jsx2(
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
  return /* @__PURE__ */ jsx2(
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
  return /* @__PURE__ */ jsxs(
    "div",
    {
      style: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        margin: "20px 0"
      },
      children: [
        /* @__PURE__ */ jsx2("div", { style: { height: "1px", flex: 1, background: "#e4e4e7" } }),
        /* @__PURE__ */ jsx2("span", { style: { fontSize: "12px", color: "#a1a1aa" }, children: "or" }),
        /* @__PURE__ */ jsx2("div", { style: { height: "1px", flex: 1, background: "#e4e4e7" } })
      ]
    }
  );
}
function ErrorText({ children }) {
  if (!children) return null;
  return /* @__PURE__ */ jsx2("p", { style: { margin: "8px 0 0", fontSize: "13px", color: "#dc2626" }, children });
}
function MutedLink({ href, children }) {
  return /* @__PURE__ */ jsx2("a", { href, style: { color: "#18181b", textDecoration: "underline" }, children });
}
function Footer({ children }) {
  return /* @__PURE__ */ jsx2(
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
  return /* @__PURE__ */ jsx2("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, children: /* @__PURE__ */ jsx2("path", { d: "M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.04-.02-2.05-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.6-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.89-.01 3.29 0 .32.22.7.83.58A12.01 12.01 0 0 0 24 12.5C24 5.87 18.63.5 12 .5z" }) });
}
function GoogleIcon() {
  return /* @__PURE__ */ jsxs("svg", { width: "16", height: "16", viewBox: "0 0 48 48", "aria-hidden": true, children: [
    /* @__PURE__ */ jsx2("path", { fill: "#EA4335", d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" }),
    /* @__PURE__ */ jsx2("path", { fill: "#4285F4", d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" }),
    /* @__PURE__ */ jsx2("path", { fill: "#FBBC05", d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" }),
    /* @__PURE__ */ jsx2("path", { fill: "#34A853", d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" })
  ] });
}
function CenterMessage({
  title,
  body,
  tone = "muted"
}) {
  const color = tone === "error" ? "#dc2626" : tone === "success" ? "#16a34a" : "#71717a";
  return /* @__PURE__ */ jsxs("div", { style: { textAlign: "center", fontFamily: font }, children: [
    title && /* @__PURE__ */ jsx2("h1", { style: { margin: "0 0 8px", fontSize: "18px", fontWeight: 700, color: "#18181b" }, children: title }),
    /* @__PURE__ */ jsx2("p", { style: { margin: 0, fontSize: "14px", lineHeight: 1.6, color }, children: body })
  ] });
}

// src/react/sign-in.tsx
import { jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
var stack = { display: "flex", flexDirection: "column", gap: "12px" };
function NomadSignIn({
  signUpUrl = "/sign-up",
  afterSignInUrl = "/app",
  appearance
}) {
  const { client, error: clientError } = useNomadClient();
  const { methods, projectName, loading, error: configError } = useNomadConfig();
  const { primary, radius } = resolveAppearance(appearance);
  const [email, setEmail] = useState3("");
  const [password, setPassword] = useState3("");
  const [busy, setBusy] = useState3(null);
  const [formError, setFormError] = useState3("");
  if (clientError) {
    return /* @__PURE__ */ jsx3(Screen, { children: /* @__PURE__ */ jsx3(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadSignIn: ${clientError}` }) });
  }
  if (loading || !methods) {
    return /* @__PURE__ */ jsx3(Screen, { children: /* @__PURE__ */ jsx3(CenterMessage, { tone: configError ? "error" : "muted", body: configError ?? "Loading\u2026" }) });
  }
  if (!methods.emailPassword && !methods.google && !methods.github) {
    return /* @__PURE__ */ jsx3(Screen, { children: /* @__PURE__ */ jsx3(CenterMessage, { tone: "error", title: "Sign-in unavailable", body: "No sign-in methods enabled. Contact the administrator." }) });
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
  return /* @__PURE__ */ jsx3(Screen, { children: /* @__PURE__ */ jsxs2(Card, { radius, children: [
    /* @__PURE__ */ jsxs2(Title, { children: [
      "Sign in",
      projectName ? ` to ${projectName}` : ""
    ] }),
    showOAuth && /* @__PURE__ */ jsxs2("div", { style: stack, children: [
      methods.github && /* @__PURE__ */ jsxs2(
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
            /* @__PURE__ */ jsx3(GitHubIcon, {}),
            " Continue with GitHub"
          ]
        }
      ),
      methods.google && /* @__PURE__ */ jsxs2(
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
            /* @__PURE__ */ jsx3(GoogleIcon, {}),
            " Continue with Google"
          ]
        }
      )
    ] }),
    showOAuth && methods.emailPassword && /* @__PURE__ */ jsx3(Separator, {}),
    methods.emailPassword && /* @__PURE__ */ jsxs2("form", { onSubmit, style: stack, children: [
      /* @__PURE__ */ jsx3(Input, { type: "email", value: email, onChange: setEmail, placeholder: "Email", autoComplete: "email", radius, disabled: busy !== null }),
      /* @__PURE__ */ jsx3(Input, { type: "password", value: password, onChange: setPassword, placeholder: "Password", autoComplete: "current-password", radius, disabled: busy !== null }),
      /* @__PURE__ */ jsx3(Button, { type: "submit", variant: "primary", radius, primary, disabled: busy !== null, children: busy === "email" ? "Signing in\u2026" : "Continue" }),
      /* @__PURE__ */ jsx3("div", { style: { textAlign: "center" }, children: /* @__PURE__ */ jsx3("a", { href: "/reset-password", style: { fontSize: "13px", color: "#71717a", textDecoration: "underline" }, children: "Forgot password?" }) })
    ] }),
    /* @__PURE__ */ jsx3(ErrorText, { children: formError }),
    /* @__PURE__ */ jsxs2(Footer, { children: [
      "Don't have an account? ",
      /* @__PURE__ */ jsx3(MutedLink, { href: signUpUrl, children: "Sign up" })
    ] })
  ] }) });
}

// src/react/sign-up.tsx
import { useState as useState4 } from "react";
import { jsx as jsx4, jsxs as jsxs3 } from "react/jsx-runtime";
var stack2 = { display: "flex", flexDirection: "column", gap: "12px" };
function NomadSignUp({
  signInUrl = "/sign-in",
  afterSignUpUrl = "/verify-email",
  appearance
}) {
  const { client, error: clientError } = useNomadClient();
  const { methods, projectName, loading, error: configError } = useNomadConfig();
  const { primary, radius } = resolveAppearance(appearance);
  const [name, setName] = useState4("");
  const [email, setEmail] = useState4("");
  const [password, setPassword] = useState4("");
  const [busy, setBusy] = useState4(null);
  const [formError, setFormError] = useState4("");
  if (clientError) {
    return /* @__PURE__ */ jsx4(Screen, { children: /* @__PURE__ */ jsx4(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadSignUp: ${clientError}` }) });
  }
  if (loading || !methods) {
    return /* @__PURE__ */ jsx4(Screen, { children: /* @__PURE__ */ jsx4(CenterMessage, { tone: configError ? "error" : "muted", body: configError ?? "Loading\u2026" }) });
  }
  if (!methods.emailPassword && !methods.google && !methods.github) {
    return /* @__PURE__ */ jsx4(Screen, { children: /* @__PURE__ */ jsx4(CenterMessage, { tone: "error", title: "Sign-up unavailable", body: "No sign-in methods enabled. Contact the administrator." }) });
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
  return /* @__PURE__ */ jsx4(Screen, { children: /* @__PURE__ */ jsxs3(Card, { radius, children: [
    /* @__PURE__ */ jsxs3(Title, { children: [
      "Create your account",
      projectName ? ` \xB7 ${projectName}` : ""
    ] }),
    showOAuth && /* @__PURE__ */ jsxs3("div", { style: stack2, children: [
      methods.github && /* @__PURE__ */ jsxs3(Button, { variant: "dark", radius, primary, disabled: busy !== null, onClick: () => {
        setBusy("github");
        client?.auth.signInWithGitHub();
      }, children: [
        /* @__PURE__ */ jsx4(GitHubIcon, {}),
        " Continue with GitHub"
      ] }),
      methods.google && /* @__PURE__ */ jsxs3(Button, { variant: "outline", radius, primary, disabled: busy !== null, onClick: () => {
        setBusy("google");
        client?.auth.signInWithGoogle();
      }, children: [
        /* @__PURE__ */ jsx4(GoogleIcon, {}),
        " Continue with Google"
      ] })
    ] }),
    showOAuth && methods.emailPassword && /* @__PURE__ */ jsx4(Separator, {}),
    methods.emailPassword && /* @__PURE__ */ jsxs3("form", { onSubmit, style: stack2, children: [
      /* @__PURE__ */ jsx4(Input, { type: "text", value: name, onChange: setName, placeholder: "Name (optional)", autoComplete: "name", radius, disabled: busy !== null }),
      /* @__PURE__ */ jsx4(Input, { type: "email", value: email, onChange: setEmail, placeholder: "Email", autoComplete: "email", radius, disabled: busy !== null }),
      /* @__PURE__ */ jsx4(Input, { type: "password", value: password, onChange: setPassword, placeholder: "Password (min 8 characters)", autoComplete: "new-password", radius, disabled: busy !== null }),
      /* @__PURE__ */ jsx4(Button, { type: "submit", variant: "primary", radius, primary, disabled: busy !== null, children: busy === "email" ? "Creating account\u2026" : "Continue" })
    ] }),
    /* @__PURE__ */ jsx4(ErrorText, { children: formError }),
    /* @__PURE__ */ jsxs3(Footer, { children: [
      "Already have an account? ",
      /* @__PURE__ */ jsx4(MutedLink, { href: signInUrl, children: "Sign in" })
    ] })
  ] }) });
}

// src/react/verify-email.tsx
import { useEffect as useEffect3, useState as useState5 } from "react";
import { jsx as jsx5, jsxs as jsxs4 } from "react/jsx-runtime";
function NomadVerifyEmail({
  afterVerifyUrl = "/app",
  appearance
}) {
  const { client, error: clientError } = useNomadClient();
  const { primary, radius } = resolveAppearance(appearance);
  const [email, setEmail] = useState5(null);
  const [checking, setChecking] = useState5(true);
  const [resending, setResending] = useState5(false);
  const [message, setMessage] = useState5("");
  useEffect3(() => {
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
    return /* @__PURE__ */ jsx5(Screen, { children: /* @__PURE__ */ jsx5(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadVerifyEmail: ${clientError}` }) });
  }
  if (checking || !email) {
    return /* @__PURE__ */ jsx5(Screen, { children: /* @__PURE__ */ jsx5(CenterMessage, { body: "Loading\u2026" }) });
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
  return /* @__PURE__ */ jsx5(Screen, { children: /* @__PURE__ */ jsxs4(Card, { radius, children: [
    /* @__PURE__ */ jsx5(Title, { children: "Verify your email" }),
    /* @__PURE__ */ jsxs4("p", { style: { textAlign: "center", color: "#52525b", fontSize: "14px", lineHeight: 1.6, margin: "0 0 24px" }, children: [
      "We sent a verification link to ",
      /* @__PURE__ */ jsx5("strong", { children: email }),
      ". Click the link in the email to access your account."
    ] }),
    /* @__PURE__ */ jsx5(Button, { variant: "primary", primary, radius, disabled: resending, onClick: resend, children: resending ? "Sending\u2026" : "Resend verification email" }),
    message && /* @__PURE__ */ jsx5("p", { style: { textAlign: "center", fontSize: "13px", color: "#71717a", marginTop: "12px" }, children: message }),
    /* @__PURE__ */ jsxs4("p", { style: { textAlign: "center", fontSize: "13px", color: "#a1a1aa", marginTop: "24px" }, children: [
      "Wrong email?",
      " ",
      /* @__PURE__ */ jsx5("span", { onClick: signOut, style: { color: "#18181b", textDecoration: "underline", cursor: "pointer" }, children: "Sign out" })
    ] })
  ] }) });
}

// src/react/oauth-callback.tsx
import { useEffect as useEffect4, useState as useState6 } from "react";
import { jsx as jsx6 } from "react/jsx-runtime";
function NomadOAuthCallback({
  afterCallbackUrl = "/app"
}) {
  const { client, error: clientError } = useNomadClient();
  const [status, setStatus] = useState6("loading");
  const [errorMsg, setErrorMsg] = useState6("");
  useEffect4(() => {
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
    return /* @__PURE__ */ jsx6(Screen, { children: /* @__PURE__ */ jsx6(CenterMessage, { tone: "error", title: "Configuration error", body: `NomadOAuthCallback: ${clientError}` }) });
  }
  if (status === "error") {
    return /* @__PURE__ */ jsx6(Screen, { children: /* @__PURE__ */ jsx6(CenterMessage, { tone: "error", body: errorMsg }) });
  }
  return /* @__PURE__ */ jsx6(Screen, { children: /* @__PURE__ */ jsx6(CenterMessage, { tone: "success", body: "Signing you in\u2026" }) });
}
export {
  NomadOAuthCallback,
  NomadProvider,
  NomadSignIn,
  NomadSignUp,
  NomadVerifyEmail,
  useNomadAuth,
  useNomadConfig
};
