import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { translations } from '../i18n/translations'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [lang, setLang] = useState('fr')
  const [loading, setLoading] = useState(true)

  const t = (key) => translations[lang][key] || key
  const toggleLang = () => setLang(l => l === 'fr' ? 'en' : 'fr')
  const isAdmin = profile?.role === 'admin'
  const isApproved = profile?.status === 'approved'

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
    setLoading(false)
  }

  async function login(username, password) {
    const email = `${username.toLowerCase()}@sams.local`
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return error
    // Vérifier statut après login
    const { data: prof } = await supabase.from('profiles').select('status').eq('id', (await supabase.auth.getUser()).data.user?.id).single()
    if (prof?.status === 'pending') {
      await supabase.auth.signOut()
      return { message: 'pending' }
    }
    if (prof?.status === 'rejected') {
      await supabase.auth.signOut()
      return { message: 'rejected' }
    }
    return null
  }

  async function register(username, password) {
    const email = `${username.toLowerCase()}@sams.local`
    // Vérifier si username déjà pris
    const { data: existing } = await supabase.from('profiles').select('id').eq('username', username.toLowerCase()).single()
    if (existing) return { message: 'username_taken' }

    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return error
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        username: username.toLowerCase(),
        full_name: username,
        status: 'pending',
        role: 'doctor',
      })
      await supabase.auth.signOut()
    }
    return null
  }

  async function logout() {
    await supabase.auth.signOut()
  }

  return (
    <AppContext.Provider value={{ user, profile, lang, t, toggleLang, login, logout, register, loading, isAdmin, isApproved }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
