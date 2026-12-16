import { createClient } from '@supabase/supabase-js'
// "Remember me" keeps the session after the browser closes.
export const remember = (on: boolean) => localStorage.setItem('remember', on ? '1' : '0')
const store = () => (localStorage.getItem('remember') === '0' ? sessionStorage : localStorage)
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
  auth: { storage: {
    getItem: k => store().getItem(k),
    setItem: (k, v) => store().setItem(k, v),
    removeItem: k => { localStorage.removeItem(k); sessionStorage.removeItem(k) },
  } },
})
