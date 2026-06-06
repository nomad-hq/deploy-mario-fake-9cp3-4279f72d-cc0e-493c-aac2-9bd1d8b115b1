import { getServerUser } from "@/lib/nomad-server"
import { MarioGame } from "@/components/MarioGame"

export default async function AppHome() {
  const user = await getServerUser()

  return (
    <div>
      <h1 className="text-3xl font-bold text-zinc-900">
        Welcome, {user?.email}
      </h1>
      <p className="mt-2 text-zinc-600">
        🍄 Ton aventure t&apos;attend — clique sur le jeu puis utilise les flèches.
      </p>

      <div className="mt-8">
        <MarioGame />
      </div>
    </div>
  )
}
