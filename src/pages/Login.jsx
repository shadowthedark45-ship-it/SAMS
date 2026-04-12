import { useState } from 'react'
import { useApp } from '../lib/AppContext'

export default function Login() {
  const { toggleLang, login, register } = useApp()
  const [tab, setTab] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    const err = await login(username.trim(), password)
    if (err) {
      if (err.message === 'pending') setError('Compte en attente de validation par un administrateur.')
      else if (err.message === 'rejected') setError('Votre demande a été refusée.')
      else setError('Identifiants incorrects.')
    }
    setLoading(false)
  }

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    if (!username.trim()) { setError('Username obligatoire.'); return }
    if (username.includes(' ')) { setError('Pas d\'espaces dans le username.'); return }
    if (password.length < 6) { setError('Mot de passe : 6 caractères minimum.'); return }
    if (password !== password2) { setError('Les mots de passe ne correspondent pas.'); return }
    setLoading(true)
    const err = await register(username.trim(), password)
    if (err) {
      if (err.message === 'username_taken') setError('Ce username est déjà pris.')
      else setError(err.message || 'Erreur lors de l\'inscription.')
      setLoading(false)
      return
    }
    setTab('done')
    setLoading(false)
  }

  const inputStyle = {
    width:'100%', padding:'9px 11px', border:'1px solid #d1d5db',
    borderRadius:7, fontSize:13, outline:'none', fontFamily:'inherit'
  }
  const labelStyle = {
    display:'block', fontSize:11, fontWeight:600, color:'#666',
    textTransform:'uppercase', letterSpacing:'.06em', marginBottom:4
  }

  return (
    <div style={{
      minHeight:'100vh',
      background:'linear-gradient(135deg, #1a3a5c 0%, #29629b 100%)',
      display:'flex', alignItems:'center', justifyContent:'center', padding:20
    }}>
      <div style={{ width:'100%', maxWidth:400 }}>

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

        <div style={{ background:'#fff', borderRadius:14, padding:28, boxShadow:'0 16px 48px rgba(0,0,0,0.25)' }}>

          {tab === 'done' ? (
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>⏳</div>
              <div style={{ fontSize:16, fontWeight:600, color:'#1a3a5c', marginBottom:8 }}>Demande envoyée</div>
              <div style={{ fontSize:13, color:'#666', lineHeight:1.6, marginBottom:20 }}>
                Le compte <strong>@{username}</strong> est en attente de validation par un administrateur SAMS.
              </div>
              <button onClick={() => { setTab('login'); setUsername(''); setPassword(''); setPassword2('') }}
                style={{ background:'#1a3a5c', color:'#fff', border:'none', borderRadius:7, padding:'9px 20px', fontSize:13, cursor:'pointer' }}>
                Retour à la connexion
              </button>
            </div>
          ) : (
            <>
              <div style={{ display:'flex', borderBottom:'1px solid #e5e7eb', marginBottom:20 }}>
                {[['login','Connexion'],['register','Inscription']].map(([k,label]) => (
                  <button key={k} onClick={() => { setTab(k); setError('') }} style={{
                    flex:1, padding:'8px 0', border:'none', background:'none',
                    fontSize:13, fontWeight:600, cursor:'pointer',
                    color: tab===k ? '#1a3a5c' : '#999',
                    borderBottom: tab===k ? '2px solid #29629b' : '2px solid transparent',
                    transition:'all .15s'
                  }}>{label}</button>
                ))}
              </div>

              {tab === 'login' ? (
                <form onSubmit={handleLogin}>
                  <div style={{ marginBottom:12 }}>
                    <label style={labelStyle}>Username</label>
                    <div style={{ position:'relative' }}>
                      <span style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#aaa', fontSize:13 }}>@</span>
                      <input value={username} onChange={e => setUsername(e.target.value)} required autoFocus
                        style={{ ...inputStyle, paddingLeft:26 }} placeholder="tonusername" />
                    </div>
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={labelStyle}>Mot de passe</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle} />
                  </div>
                  {error && <div style={{ background:'#fff0f0', color:'#c0392b', border:'1px solid #f5a0a0', borderRadius:7, padding:'8px 12px', fontSize:13, marginBottom:12 }}>{error}</div>}
                  <button type="submit" disabled={loading} style={{ width:'100%', padding:10, background:'#1a3a5c', color:'#fff', border:'none', borderRadius:7, fontSize:13, fontWeight:600, cursor:'pointer' }}>
                    {loading ? '…' : 'Se connecter'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister}>
                  <div style={{ marginBottom:12 }}>
                    <label style={labelStyle}>Choisir un username</label>
                    <div style={{ position:'relative' }}>
                      <span style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#aaa', fontSize:13 }}>@</span>
                      <input value={username} onChange={e => setUsername(e.target.value.replace(/\s/g,''))} required autoFocus
                        style={{ ...inputStyle, paddingLeft:26 }} placeholder="tonusername" />
                    </div>
                  </div>
                  <div style={{ marginBottom:12 }}>
                    <label style={labelStyle}>Mot de passe</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle} />
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={labelStyle}>Confirmer le mot de passe</label>
                    <input type="password" value={password2} onChange={e => setPassword2(e.target.value)} required style={inputStyle} />
                  </div>
                  {error && <div style={{ background:'#fff0f0', color:'#c0392b', border:'1px solid #f5a0a0', borderRadius:7, padding:'8px 12px', fontSize:13, marginBottom:12 }}>{error}</div>}
                  <button type="submit" disabled={loading} style={{ width:'100%', padding:10, background:'#1a3a5c', color:'#fff', border:'none', borderRadius:7, fontSize:13, fontWeight:600, cursor:'pointer' }}>
                    {loading ? '…' : 'Envoyer la demande'}
                  </button>
                  <div style={{ fontSize:11, color:'#999', textAlign:'center', marginTop:10 }}>
                    Votre compte sera activé après validation par un admin.
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        <button onClick={toggleLang} style={{ display:'block', margin:'16px auto 0', background:'none', border:'none', color:'rgba(255,255,255,0.5)', fontSize:12, cursor:'pointer' }}>
          FR / EN
        </button>
      </div>
    </div>
  )
}
