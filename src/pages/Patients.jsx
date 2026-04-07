import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'
import NewPatientModal from '../components/NewPatientModal'

export default function Patients() {
  const { t, profile } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [specialty, setSpecialty] = useState(params.get('specialty') || '')
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(params.get('new') === '1')

  const fetch = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('patients').select('*').order('last_name')
    if (search) q = q.or(`last_name.ilike.%${search}%,first_name.ilike.%${search}%`)
    if (specialty) q = q.eq('specialty', specialty)
    const { data } = await q
    setPatients(data || [])
    setLoading(false)
  }, [search, specialty])

  useEffect(() => { fetch() }, [fetch])

  function calcAge(dob) {
    if (!dob) return null
    const b = new Date(dob), n = new Date()
    let age = n.getFullYear() - b.getFullYear()
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--
    return age
  }

  return (
    <div>
      <div className="flex-between mb-3">
        <h1 style={{ fontSize:22, fontWeight:700, color:'var(--navy)' }}>{t('patients')}</h1>
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ {t('newPatient')}</button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-3">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('search')} style={{ maxWidth:280 }} />
        <select value={specialty} onChange={e => setSpecialty(e.target.value)} style={{ maxWidth:200 }}>
          <option value="">{t('specialties')}</option>
          {SPECIALTIES.map(s => <option key={s} value={s}>{t(s)}</option>)}
        </select>
        {(search || specialty) && (
          <button className="btn btn-sm" onClick={() => { setSearch(''); setSpecialty('') }}>✕</button>
        )}
        <div style={{ marginLeft:'auto', color:'var(--muted)', fontSize:12, alignSelf:'center' }}>
          {patients.length} patient(s)
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead>
              <tr style={{ background:'var(--navy)' }}>
                {[t('lastName'), t('firstName'), t('age'), t('specialty'), t('bloodType'), ''].map((h,i) => (
                  <th key={i} style={{ padding:'9px 12px', textAlign:'left', color:'#fff', fontSize:11, fontWeight:600, letterSpacing:'.05em', textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ padding:20, textAlign:'center', color:'var(--muted)' }}>{t('loading')}</td></tr>
              ) : patients.length === 0 ? (
                <tr><td colSpan={6} style={{ padding:20, textAlign:'center', color:'var(--muted)' }}>{t('noPatients')}</td></tr>
              ) : patients.map(p => (
                <tr key={p.id}
                  onClick={() => navigate(`/patients/${p.id}`)}
                  style={{ borderBottom:'1px solid var(--border)', cursor:'pointer', transition:'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background='var(--lblue)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}
                >
                  <td style={{ padding:'10px 12px', fontWeight:600 }}>{p.last_name?.toUpperCase()}</td>
                  <td style={{ padding:'10px 12px' }}>{p.first_name}</td>
                  <td style={{ padding:'10px 12px', color:'var(--muted)' }}>{calcAge(p.dob) ?? '—'} ans</td>
                  <td style={{ padding:'10px 12px' }}>
                    <span className="pill pill-blue">{t(p.specialty) || '—'}</span>
                  </td>
                  <td style={{ padding:'10px 12px', fontWeight:600, color:'var(--blue)' }}>{p.blood_type || '—'}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right' }}>
                    <span style={{ color:'var(--muted)', fontSize:16 }}>›</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showNew && <NewPatientModal onClose={() => setShowNew(false)} onCreated={id => navigate(`/patients/${id}`)} />}
    </div>
  )
}
