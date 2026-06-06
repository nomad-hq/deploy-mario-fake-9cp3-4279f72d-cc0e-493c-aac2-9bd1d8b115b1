import { NomadSignUp } from "@nomad/sdk/react"

export default function Page() {
  return <NomadSignUp signInUrl="/sign-in" afterSignUpUrl="/verify-email" />
}
