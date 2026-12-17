import { db, reply, serve } from '../_shared/common.ts'

serve(async (userId, { password }) => {
  const { data: admin } = await db.from('admin_users').select('id').eq('id', userId).single()
  if (!admin) return reply({ error: 'Not an administrator.' }, 403)
  if (typeof password !== 'string' || ![/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].every(r => r.test(password))) return reply({ error: 'Use 8+ characters with uppercase, lowercase, number and symbol.' }, 400)
  const { error } = await db.auth.admin.updateUserById(userId, { password })
  if (error) return reply({ error: error.message }, 400)
  const { error: e } = await db.from('admin_users').update({ must_change_password: false }).eq('id', userId)
  if (e) throw e
  return reply({ ok: true })
})
