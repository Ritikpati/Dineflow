import { createClient } from '@supabase/supabase-js'
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_TEMP_PASSWORD } = process.env
if (!ADMIN_TEMP_PASSWORD) throw new Error('Set ADMIN_TEMP_PASSWORD')
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const { data, error } = await db.auth.admin.createUser({ email: 'ritik@dineflow.local', password: ADMIN_TEMP_PASSWORD, email_confirm: true })
if (error) throw error
const id = data.user.id
for (const q of [db.from('profiles').update({ role: 'admin', full_name: 'Ritik' }).eq('id', id), db.from('admin_users').insert({ id, username: 'ritik' })]) {
  const r = await q
  if (r.error) throw r.error
}
console.log('Admin "ritik" created. Password change required.')
