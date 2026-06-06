import * as react_jsx_runtime from 'react/jsx-runtime';
import { ReactNode } from 'react';
import { N as NomadUser } from '../types-AeS_LMLf.cjs';

declare function NomadProvider({ projectId, baseUrl, children, }: {
    projectId: string;
    baseUrl?: string;
    children: ReactNode;
}): react_jsx_runtime.JSX.Element;

interface UseNomadAuthResult {
    user: NomadUser | null;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    signOut: () => Promise<void>;
}
/** Current end-user state, auto-fetched on mount + refreshed on cross-tab changes. */
declare function useNomadAuth(): UseNomadAuthResult;

interface AuthMethodsConfig {
    emailPassword: boolean;
    google: boolean;
    github: boolean;
    magicLinks: boolean;
    twoFactor: boolean;
}
interface UseNomadConfigResult {
    projectName: string | null;
    methods: AuthMethodsConfig | null;
    loading: boolean;
    error: string | null;
}
/** Fetch a project's enabled auth methods (SWR-style: cache + revalidate). */
declare function useNomadConfig(): UseNomadConfigResult;

interface Appearance {
    primaryColor?: string;
    borderRadius?: string;
}

interface NomadSignInProps {
    signUpUrl?: string;
    afterSignInUrl?: string;
    appearance?: Appearance;
}
declare function NomadSignIn({ signUpUrl, afterSignInUrl, appearance, }: NomadSignInProps): react_jsx_runtime.JSX.Element;

interface NomadSignUpProps {
    signInUrl?: string;
    afterSignUpUrl?: string;
    appearance?: Appearance;
}
declare function NomadSignUp({ signInUrl, afterSignUpUrl, appearance, }: NomadSignUpProps): react_jsx_runtime.JSX.Element;

interface NomadVerifyEmailProps {
    afterVerifyUrl?: string;
    appearance?: Appearance;
}
declare function NomadVerifyEmail({ afterVerifyUrl, appearance, }: NomadVerifyEmailProps): react_jsx_runtime.JSX.Element;

interface NomadOAuthCallbackProps {
    afterCallbackUrl?: string;
}
declare function NomadOAuthCallback({ afterCallbackUrl, }: NomadOAuthCallbackProps): react_jsx_runtime.JSX.Element;

export { type Appearance, type AuthMethodsConfig, NomadOAuthCallback, type NomadOAuthCallbackProps, NomadProvider, NomadSignIn, type NomadSignInProps, NomadSignUp, type NomadSignUpProps, NomadVerifyEmail, type NomadVerifyEmailProps, type UseNomadAuthResult, type UseNomadConfigResult, useNomadAuth, useNomadConfig };
