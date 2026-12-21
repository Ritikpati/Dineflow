import { db, reply, serve } from '../_shared/common.ts'

// Only a full admin can create employee logins.
serve(async (userId, { action, id: staffId, username, full_name, password, permissions }) => {
  const { data: admin } = await db.from('admin_users').select('id').eq('id', userId).eq('must_change_password', false).maybeSingle()
  if (!admin) return reply({ error: 'Not an administrator.' }, 403)
  if (action === 'edit' || action === 'delete') {
    // Only ever touch accounts listed as employees, never admins or customers.
    const { data: s } = await db.from('staff').select('id').eq('id', staffId).maybeSingle()
    if (!s) return reply({ error: 'Employee not found.' }, 404)
    if (action === 'delete') {
      const { error } = await db.auth.admin.deleteUser(staffId)
      return error ? reply({ error: 'This employee has order history. Disable the account instead.' }, 400) : reply({ ok: true })
    }
    const newName = String(full_name ?? '').trim()
    if (!newName) return reply({ error: 'Enter the employee name.' }, 400)
    if (password && String(password).length < 8) return reply({ error: 'Password needs at least 8 characters.' }, 400)
    if (password) {
      const { error } = await db.auth.admin.updateUserById(staffId, { password })
      if (error) return reply({ error: error.message }, 400)
    }
    const a = await db.from('staff').update({ full_name: newName }).eq('id', staffId)
    const b = await db.from('profiles').update({ full_name: newName }).eq('id', staffId)
    if (a.error || b.error) return reply({ error: (a.error ?? b.error)!.message }, 400)
    return reply({ ok: true })
  }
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