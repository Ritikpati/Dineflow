import { createClient } from 'npm:@supabase/supabase-js@2'
export const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
export const keyId = Deno.env.get('RAZORPAY_KEY_ID')!
export const secret = Deno.env.get('RAZORPAY_KEY_SECRET')!
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })

export async function razorpay(path: string, body?: unknown) {
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${btoa(`${keyId}:${secret}`)}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) { console.error('Razorpay', path, res.status); throw new Error('Payment service error') }
  return res.json()
}

// Every function checks the logged-in user here.
export function serve(handler: (userId: string, body: any) => Promise<Response>) {
  Deno.serve(async req => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    try {
      const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
      const { data } = await db.auth.getUser(token)
      if (!data.user) return reply({ error: 'Please log in again.' }, 401)
      const { data: profile } = await db.from('profiles').select('is_active').eq('id', data.user.id).single()
      if (!profile?.is_active) return reply({ error: 'Account disabled.' }, 403)
      return await handler(data.user.id, await req.json())
    } catch (e) {
      console.error((e as Error).message)
      return reply({ error: 'Something went wrong. Please try again.' }, 500)
    }
  })
}
