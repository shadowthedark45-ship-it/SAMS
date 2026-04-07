import { useState } from 'react'
import { useApp } from '../lib/AppContext'

export default function Login() {
  const { t, login, toggleLang } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    const err = await login(email, password)
    if (err) setError(t('loginError'))
    setLoading(false)
  }

  return (
    <div style={{
      minHeight:'100vh', background:'linear-gradient(135deg, var(--navy) 0%, var(--blue) 100%)',
      display:'flex', alignItems:'center', justifyContent:'center', padding:20
    }}>
      <div style={{ width:'100%', maxWidth:400 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{
            width:64, height:64, background:'rgba(255,255,255,0.15)', borderRadius:'50%',
            display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px'
          }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect x="13" y="2" width="6" height="28" rx="2.5" fill="white"/>
              <rect x="2" y="13" width="28" height="6" rx="2.5" fill="white"/>
            </svg>
          </div>
          <div style={{ color:'#fff', fontSize:28, fontWeight:800, letterSpacing:2 }}>SAMS</div>
          <div style={{ color:'rgba(255,255,255,0.6)', fontSize:13, marginTop:4 }}>San Andreas Medical Service</div>
        </div>

        {/* Card */}
        <div style={{
          background:'#fff', borderRadius:14, padding:28,
          boxShadow:'0 16px 48px rgba(0,0,0,0.25)'
        }}>
          <h2 style={{ fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:20 }}>{t('login')}</h2>

          <form onSubmit={handleSubmit}>
            <div className="field mb-2">
              <label>{t('email')}</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
            </div>
            <div className="field mb-2">
              <label>{t('password')}</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>

            {error && (
              <div style={{ background:'var(--red-bg)', color:'var(--red)', border:'1px solid var(--red-bd)', borderRadius:'var(--rsm)', padding:'8px 12px', fontSize:13, marginBottom:12 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width:'100%', justifyContent:'center', padding:10 }} disabled={loading}>
              {loading ? '…' : t('loginBtn')}
            </button>
          </form>
        </div>

        <button onClick={toggleLang} style={{
          display:'block', margin:'16px auto 0', background:'none', border:'none',
          color:'rgba(255,255,255,0.5)', fontSize:12, cursor:'pointer'
        }}>FR / EN</button>
      </div>
    </div>
  )
}
