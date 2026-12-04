import type { APIRoute } from 'astro'
import { safeNext } from '../../../lib/auth'

export const POST: APIRoute = async ({ locals, request, redirect }) => {
  const form = await request.formData()
  const email = form.get('email') as string
  const password = form.get('password') as string
  const next = safeNext(form.get('next'))

  const { error } = await locals.supabase.auth.signInWithPassword({ email, password })

  if (error) {
    const nextQ = next ? `&next=${encodeURIComponent(next)}` : ''
    return redirect(`/login?error=${encodeURIComponent(error.message)}${nextQ}`)
  }

  return redirect(next ?? '/')
}
