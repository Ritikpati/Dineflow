import { db, reply, serve } from '../_shared/common.ts'

// Only a full admin can create employee logins.
serve(async (userId, { username, full_name, password, permissions }) => {
  const { data: admin } = await db.from('admin_users').select('id').eq('id', userId).eq('must_change_password', false).maybeSingle()
  if (!admin) return reply({ error: 'Not an administrator.' }, 403)
  const name = String(username ?? '').trim().toLowerCase()
  if (!/^[a-z0-9._-]{3,30}$/.test(name)) return reply({ error: 'Username: 3-30 letters, numbers, dot, dash or underscore.' }, 400)
  if (typeof password !== 'string' || password.length < 8) return reply({ error: 'Password needs at least 8 characters.' }, 400)
  const { data, error } = await db.auth.admin.createUser({ email: `${name}@dineflow.local`, password, email_confirm: true, user_metadata: { full_name } })
  if (error) return reply({ error: error.message }, 400)
  const id = data.user.id
  const a = await db.from('profiles').update({ role: 'staff' }).eq('id', id)
  const b = await db.from('staff').insert({ id, username: name, full_name, permissions })
  if (a.error || b.error) {
    await db.auth.admin.deleteUser(id)
    return reply({ error: (a.error ?? b.error)!.message }, 400)
  }
  return reply({ ok: true })
})