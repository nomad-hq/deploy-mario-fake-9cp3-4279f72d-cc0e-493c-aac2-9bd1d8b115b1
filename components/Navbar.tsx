"use client"
import { useRouter } from "next/navigation"
import { nomad } from "@/lib/nomad"

export function Navbar({ email }: { email: string }) {
  const router = useRouter()
  async function signOut() {
    await nomad.auth.signOut()
    document.cookie = "nomad_token=; path=/; max-age=0"
    router.push("/")
  }
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
        <span className="font-bold text-zinc-900">🍄 Mini Mario</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-600">{email}</span>
          <button
            onClick={signOut}
            className="rounded-lg border-2 border-black bg-white px-4 py-2 text-sm font-medium text-black hover:bg-zinc-100"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
