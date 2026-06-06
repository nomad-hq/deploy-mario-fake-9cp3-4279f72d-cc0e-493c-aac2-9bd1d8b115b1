interface NomadUser {
    id: string;
    email: string;
    name: string | null;
    avatarUrl: string | null;
    metadata: Record<string, unknown>;
    emailVerified: boolean;
    createdAt: string;
    lastSignInAt: string | null;
}
interface AuthResponse {
    user: NomadUser;
    token: string;
}
interface Session {
    token: string;
    /** Optional: an OAuth callback stores the token before the user is fetched. */
    user?: NomadUser;
}
interface OAuthSignInOptions {
    /** Where the provider sends the user back. Defaults to <origin>/oauth-callback. */
    redirectTo?: string;
}
interface OAuthCallbackResult {
    token: string | null;
}
interface NomadStorage {
    getSession(): Session | null;
    setSession(session: Session): void;
    clearSession(): void;
}
interface NomadConfig {
    projectId: string;
    /** Defaults to https://nomad.red */
    baseUrl?: string;
    /** Override the token store (defaults to localStorage in browser, memory in Node). */
    storage?: NomadStorage;
}
interface SignUpInput {
    email: string;
    password: string;
    name?: string;
    metadata?: Record<string, unknown>;
}
interface SignInInput {
    email: string;
    password: string;
}
interface SendEmailVerificationInput {
    /** Defaults to the currently signed-in user's email. */
    email?: string;
}
interface ResendVerificationInput {
    /** Defaults to the currently signed-in user's email. */
    email?: string;
}
interface RequestPasswordResetInput {
    email: string;
}
interface ResetPasswordInput {
    token: string;
    newPassword: string;
}
/** Generic success ack (send-verification / request-password-reset). */
interface SuccessResponse {
    success: boolean;
}
/** reset-password also returns the updated user. */
interface ResetPasswordResponse {
    success: boolean;
    user: NomadUser;
}

export type { AuthResponse as A, NomadUser as N, OAuthSignInOptions as O, ResendVerificationInput as R, SignUpInput as S, SignInInput as a, SendEmailVerificationInput as b, SuccessResponse as c, RequestPasswordResetInput as d, ResetPasswordInput as e, ResetPasswordResponse as f, OAuthCallbackResult as g, NomadConfig as h, NomadStorage as i, Session as j };
