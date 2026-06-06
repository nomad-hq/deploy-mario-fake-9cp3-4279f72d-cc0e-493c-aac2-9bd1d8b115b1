import { NomadSignIn } from "@nomad/sdk/react"

export default function Page() {
  return <NomadSignIn signUpUrl="/sign-up" afterSignInUrl="/app" />
}
