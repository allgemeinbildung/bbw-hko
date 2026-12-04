import type { APIRoute } from 'astro'
import { LOGIN_NEXT_COOKIE, safeNext } from '../../../lib/auth'

export const GET: APIRoute = async ({ locals, request, redirect, cookies }) => {
  const url = new URL(request.url)
  const origin = url.origin

  // Ziel nach dem Login ueber den OAuth-Umweg merken (Cookie statt Query, weil
  // die Redirect-URL von Supabase nur feste Adressen zulaesst).
  const next = safeNext(url.searchParams.get('next'))
  if (next) {
    cookies.set(LOGIN_NEXT_COOKIE, next, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 600,
    })
  } else {
    cookies.delete(LOGIN_NEXT_COOKIE, { path: '/' })
  }

  const { data, error } = await locals.supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      redirectTo: `${origin}/auth/callback`,
      scopes: 'email profile',
    },
  })
  if (error || !data.url) {
    return redirect(`/login?error=${encodeURIComponent('Microsoft-Login fehlgeschlagen.')}`)
  }
  return redirect(data.url)
}
