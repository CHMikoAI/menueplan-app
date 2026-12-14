// Daily Vercel Cron job (vercel.json). The free Supabase project pauses after 7 days without
// requests; one call to public.keep_alive() keeps it awake. A project that is already paused
// is not woken up by this: restore it in the Supabase dashboard.
// Uses the same variables as the frontend build (Vercel project settings).

const TIMEOUT_MS = 10_000

export default {
  async fetch(): Promise<Response> {
    const url = process.env.VITE_SUPABASE_URL
    const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
    if (!url || !key) return new Response('Supabase variables missing', { status: 500 })

    try {
      const response = await fetch(new URL('/rest/v1/rpc/keep_alive', url), {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      const body = await response.text()
      if (response.ok && body.trim() === 'true') return new Response('ok')
      console.error(`keep-alive: Supabase answered HTTP ${response.status}: ${body.slice(0, 200)}`)
      return new Response(`Supabase answered HTTP ${response.status}`, { status: 502 })
    } catch (error) {
      console.error('keep-alive: Supabase not reachable', error)
      return new Response('Supabase not reachable', { status: 502 })
    }
  },
}
