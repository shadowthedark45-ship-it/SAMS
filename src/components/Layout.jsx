import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'

const NAV = [
  { to: '/', icon: '⊞', key: 'dashboard' },
  { to: '/patients', icon: '👤', key: 'patients' },
  { to: '/indicators', icon: '📄', key: 'indicators' },
  { to: '/documentation', icon: '📚', key: 'documentation' },
  { to: '/profile', icon: '⚙', key: 'profile' },
]

export default function Layout() {
  const { t, toggleLang, logout, profile } = useApp()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden' }}>
      {/* SIDEBAR */}
      <aside style={{
        width: 'var(--sidebar)', background: 'var(--navy)',
        display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden'
      }}>
        {/* Logo */}
        <div style={{ padding:'16px 14px 12px', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
            <div style={{
              width:36, height:36, background:'var(--blue2)', borderRadius:'50%',
              display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0
            }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect x="7" y="1" width="4" height="16" rx="1.5" fill="white"/>
                <rect x="1" y="7" width="16" height="4" rx="1.5" fill="white"/>
              </svg>
            </div>
            <div>
              <div style={{ color:'#fff', fontSize:13, fontWeight:700 }}>SAMS</div>
              <div style={{ color:'rgba(255,255,255,0.5)', fontSize:10 }}>San Andreas Medical</div>
            </div>
          </div>

          {/* Profile mini */}
          {profile && (
            <div style={{
              background:'rgba(255,255,255,0.07)', borderRadius:'var(--rsm)',
              padding:'8px 10px', display:'flex', alignItems:'center', gap:8
            }}>
              <div style={{
                width:28, height:28, borderRadius:'50%', background:'var(--blue2)',
                display:'flex', alignItems:'center', justifyContent:'center',
                color:'#fff', fontSize:11, fontWeight:700, flexShrink:0
              }}>
                {(profile.full_name || 'U').charAt(0).toUpperCase()}
              </div>
              <div style={{ overflow:'hidden' }}>
                <div style={{ color:'#fff', fontSize:12, fontWeight:500, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                  {profile.full_name || 'Utilisateur'}
                </div>
                <div style={{ color:'rgba(255,255,255,0.45)', fontSize:10 }}>
                  {t(profile.specialty) || t('doctor')}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'8px 0', overflowY:'auto' }}>
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to==='/'} style={({ isActive }) => ({
              display:'flex', alignItems:'center', gap:10, padding:'10px 14px',
              color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
              background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
              borderLeft: `3px solid ${isActive ? 'var(--blue2)' : 'transparent'}`,
              textDecoration:'none', fontSize:13, fontWeight:500, transition:'all .15s'
            })}>
              <span style={{ fontSize:15 }}>{n.icon}</span>
              {t(n.key)}
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div style={{ borderTop:'1px solid rgba(255,255,255,0.08)', padding:'10px 14px', display:'flex', gap:6 }}>
          <button className="btn btn-sm" onClick={toggleLang} style={{
            flex:1, background:'rgba(255,255,255,0.07)', color:'rgba(255,255,255,0.6)',
            border:'1px solid rgba(255,255,255,0.12)', fontSize:11
          }}>{t('lang')}</button>
          <button className="btn btn-sm" onClick={handleLogout} style={{
            flex:2, background:'rgba(255,255,255,0.07)', color:'rgba(255,255,255,0.6)',
            border:'1px solid rgba(255,255,255,0.12)', fontSize:11
          }}>{t('logout')}</button>
        </div>
      </aside>

      {/* MAIN */}
      <main style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        <div style={{ flex:1, overflowY:'auto', padding:24 }}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
