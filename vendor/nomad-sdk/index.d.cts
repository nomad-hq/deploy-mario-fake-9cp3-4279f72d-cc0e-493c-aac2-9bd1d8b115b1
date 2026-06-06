import { S as SignUpInput, A as AuthResponse, a as SignInInput, N as NomadUser, b as SendEmailVerificationInput, c as SuccessResponse, R as ResendVerificationInput, d as RequestPasswordResetInput, e as ResetPasswordInput, f as ResetPasswordResponse, O as OAuthSignInOptions, g as OAuthCallbackResult, h as NomadConfig } from './types-AeS_LMLf.cjs';
export { i as NomadStorage, j as Session } from './types-AeS_LMLf.cjs';

interface AuthModule {
    signUp(input: SignUpInput): Promise<AuthResponse>;
    signIn(input: SignInInput): Promise<AuthResponse>;
    signOut(): Promise<void>;
    getCurrentUser(): Promise<NomadUser | null>;
    /** Cheap local check — true if a token is stored (doesn't hit the network). */
    isSignedIn(): boolean;
    /** (Re)send the email-verification link. Defaults to the signed-in user's email. */
    sendEmailVerification(input?: SendEmailVerificationInput): Promise<SuccessResponse>;
    /**
     * Resend the verification email. Like sendEmailVerification, but also works
     * for a signed-in-but-unverified user without passing an email (uses the JWT).
     */
    resendVerificationEmail(input?: ResendVerificationInput): Promise<SuccessResponse>;
    /** Trigger a password-reset email. Always resolves (never reveals existence). */
    requestPasswordReset(input: RequestPasswordResetInput): Promise<SuccessResponse>;
    /** Set a new password using a token from the reset email. */
    resetPassword(input: ResetPasswordInput): Promise<ResetPasswordResponse>;
    /** Redirect to Google's consent screen (browser only). */
    signInWithGoogle(options?: OAuthSignInOptions): void;
    /** Redirect to GitHub's consent screen (browser only). */
    signInWithGitHub(options?: OAuthSignInOptions): void;
    /**
     * Call on the /oauth-callback page: reads ?nomad_token from the URL, stores the
     * session, cleans the URL, and returns the token (or null if absent).
     */
    handleOAuthCallback(): OAuthCallbackResult;
}

interface NomadClient {
    projectId: string;
    auth: AuthModule;
}
declare function createNomadClient(config: NomadConfig): NomadClient;
declare const nomad: NomadClient;

type NomadErrorCode = "INVALID_CREDENTIALS" | "EMAIL_ALREADY_EXISTS" | "PROJECT_NOT_FOUND" | "NETWORK_ERROR" | "UNAUTHORIZED" | "INVALID_INPUT" | "UNKNOWN";
declare class NomadError extends Error {
    code: NomadErrorCode;
    status?: number;
    details?: unknown;
    constructor(message: string, code: NomadErrorCode, status?: number, details?: unknown);
}

export { type AuthModule, AuthResponse, type NomadClient, NomadConfig, NomadError, type NomadErrorCode, NomadUser, OAuthCallbackResult, OAuthSignInOptions, RequestPasswordResetInput, ResendVerificationInput, ResetPasswordInput, ResetPasswordResponse, SendEmailVerificationInput, SignInInput, SignUpInput, SuccessResponse, createNomadClient, nomad };
