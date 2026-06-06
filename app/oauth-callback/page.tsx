import { NomadOAuthCallback } from "@nomad/sdk/react"

export default function Page() {
  return <NomadOAuthCallback afterCallbackUrl="/app" />
}
