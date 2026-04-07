import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'

export default function Dashboard() {
  const { t, profile } = useApp()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ total: 0, mine: 0 })
  const [recent, setRecent] = useState([])

  useEffect(() => {
    fetchStats()
    fetchRecent()
  }, [profile])

  async function fetchStats() {
    const { count: total } = await supabase.from('patients').select('*', { count:'exact', head:true })
    const { count: mine } = await supabase.from('patients').select('*', { count:'exact', head:true }).eq('created_by', profile?.id || '')
    setStats({ total: total || 0, mine: mine || 0 })
  }

  async function fetchRecent() {
    const { data } = await supabase.from('consultations')
      .select('*, patients(first_name, last_name)')
      .order('created_at', { ascending: false }).limit(5)
    setRecent(data || [])
  }

  const StatCard = ({ label, value, icon, color }) => (
    <div className="card" style={{ cursor:'default' }}>
      <div className="card-body" style={{ display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ width:44, height:44, borderRadius:'50%', background:color+'22', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>{icon}</div>
        <div>
          <div style={{ fontSize:28, fontWeight:700, color }}>{value}</div>
          <div style={{ fontSize:12, color:'var(--muted)' }}>{label}</div>
        </div>
      </div>
    </div>
  )

  return (
    <div>
      <div className="flex-between mb-3">
        <div>
          <h1 style={{ fontSize:22, fontWeight:700, color:'var(--navy)' }}>{t('dashboard')}</h1>
          <div style={{ color:'var(--muted)', fontSize:13, marginTop:2 }}>
            {new Date().toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/patients?new=1')}>+ {t('newPatient')}</button>
      </div>

      {/* Stats */}
      <div className="grid3 mb-3">
        <StatCard label={t('totalPatients')} value={stats.total} icon="👥" color="var(--blue)" />
        <StatCard label={t('myPatients')} value={stats.mine} icon="📋" color="var(--green)" />
        <StatCard label={t('recentConsults')} value={recent.length} icon="🕐" color="var(--orange)" />
      </div>

      {/* Specialties */}
      <div className="card mb-3">
        <div className="card-header"><span className="card-title">{t('specialties')}</span></div>
        <div className="card-body">
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:8 }}>
            {SPECIALTIES.map(sp => (
              <button key={sp} onClick={() => navigate(`/patients?specialty=${sp}`)}
                style={{
                  padding:'10px 12px', borderRadius:'var(--rsm)',
                  border:'1px solid var(--border-md)', background:'var(--lblue)',
                  color:'var(--navy)', fontSize:12, fontWeight:500, cursor:'pointer',
                  transition:'all .15s', textAlign:'left'
                }}
                onMouseEnter={e => { e.target.style.background='var(--blue)'; e.target.style.color='#fff' }}
                onMouseLeave={e => { e.target.style.background='var(--lblue)'; e.target.style.color='var(--navy)' }}
              >
                {t(sp)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent consultations */}
      <div className="card">
        <div className="card-header"><span className="card-title">{t('recentConsults')}</span></div>
        <div className="card-body">
          {recent.length === 0 ? (
            <div style={{ color:'var(--muted)', fontSize:13, textAlign:'center', padding:16 }}>{t('noDocs')}</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {recent.map(c => (
                <div key={c.id} onClick={() => navigate(`/patients/${c.patient_id}`)}
                  style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 12px', borderRadius:'var(--rsm)', border:'1px solid var(--border)', cursor:'pointer', transition:'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background='var(--lblue)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}
                >
                  <div>
                    <div style={{ fontWeight:500, fontSize:13 }}>
                      {c.patients?.last_name?.toUpperCase()} {c.patients?.first_name}
                    </div>
                    <div style={{ fontSize:11, color:'var(--muted)', marginTop:2 }}>{c.title || '—'}</div>
                  </div>
                  <div style={{ fontSize:11, color:'var(--muted)' }}>
                    {new Date(c.created_at).toLocaleDateString('fr-FR')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
