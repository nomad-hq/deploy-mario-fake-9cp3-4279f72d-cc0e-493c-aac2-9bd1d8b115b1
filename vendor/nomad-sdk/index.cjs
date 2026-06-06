"use strict";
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

// src/index.ts
var index_exports = {};
__export(index_exports, {
  NomadError: () => NomadError,
  createNomadClient: () => createNomadClient,
  nomad: () => nomad
});
module.exports = __toCommonJS(index_exports);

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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  NomadError,
  createNomadClient,
  nomad
});
