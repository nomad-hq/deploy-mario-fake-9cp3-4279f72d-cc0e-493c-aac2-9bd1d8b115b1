import { cookies } from "next/headers"

export async function getServerUser() {
  const token = (await cookies()).get("nomad_token")?.value
  if (!token) return null
  const res = await fetch("https://nomad.red/api/sdk/v1/auth/me", {
    headers: {
      "X-Nomad-Project-Id": "cd2f093f-7189-4947-a286-b248d80ce1ac",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  })
  if (!res.ok) return null
  const data = await res.json()
  return data.user as {
    id: string
    email: string
    name: string | null
    emailVerified: boolean
  }
}
