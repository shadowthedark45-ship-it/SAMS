import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'

export default function Admin() {
  const { t, isAdmin } = useApp()
  const [pending, setPending] = useState([])
  const [approved, setApproved] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    const { data: pend } = await supabase.from('profiles').select('*').eq('status', 'pending').order('created_at')
    const { data: appr } = await supabase.from('profiles').select('*').eq('status', 'approved').order('full_name')
    setPending(pend || [])
    setApproved(appr || [])
    setLoading(false)
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2500)
  }

  async function approve(id, specialty) {
    await supabase.from('profiles').update({ status: 'approved', specialty: specialty || 'medecineGenerale' }).eq('id', id)
    showToast('Compte approuvé ✓')
    fetchAll()
  }

  async function reject(id) {
    if (!confirm('Refuser ce compte ?')) return
    await supabase.from('profiles').update({ status: 'rejected' }).eq('id', id)
    showToast('Compte refusé.', 'error')
    fetchAll()
  }

  async function updateRole(id, role) {
    await supabase.from('profiles').update({ role }).eq('id', id)
    showToast('Rôle mis à jour.')
    fetchAll()
  }

  async function updateSpecialty(id, specialty) {
    await supabase.from('profiles').update({ specialty }).eq('id', id)
    showToast('Spécialité mise à jour.')
    fetchAll()
  }

  async function revokeAccess(id) {
    if (!confirm('Révoquer l\'accès de cet utilisateur ?')) return
    await supabase.from('profiles').update({ status: 'rejected' }).eq('id', id)
    showToast('Accès révoqué.', 'error')
    fetchAll()
  }

  if (!isAdmin) {
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'60vh', color:'var(--muted)' }}>
        <div style={{ fontSize:40, marginBottom:12 }}>🔒</div>
        <div style={{ fontSize:16, fontWeight:600, color:'var(--navy)' }}>Accès restreint</div>
        <div style={{ fontSize:13, marginTop:6 }}>Réservé aux administrateurs SAMS.</div>
      </div>
    )
  }

  return (
    <div>
      <h1 style={{ fontSize:22, fontWeight:700, color:'var(--navy)', marginBottom:20 }}>Administration</h1>

      {/* DEMANDES EN ATTENTE */}
      <div className="card mb-3">
        <div className="card-header">
          <span className="card-title">Demandes en attente</span>
          {pending.length > 0 && (
            <span style={{ background:'#B22222', color:'#fff', fontSize:11, fontWeight:700, borderRadius:99, padding:'2px 8px' }}>
              {pending.length}
            </span>
          )}
        </div>
        <div className="card-body">
          {loading ? (
            <div style={{ color:'var(--muted)', fontSize:13 }}>Chargement…</div>
          ) : pending.length === 0 ? (
            <div style={{ color:'var(--muted)', fontSize:13, textAlign:'center', padding:16 }}>Aucune demande en attente ✓</div>
          ) : pending.map(p => (
            <PendingRow key={p.id} profile={p} t={t} onApprove={approve} onReject={reject} />
          ))}
        </div>
      </div>

      {/* UTILISATEURS ACTIFS */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Utilisateurs actifs ({approved.length})</span>
        </div>
        <div className="card-body">
          {approved.length === 0 ? (
            <div style={{ color:'var(--muted)', fontSize:13, textAlign:'center', padding:16 }}>Aucun utilisateur actif.</div>
          ) : (
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead>
                <tr style={{ background:'var(--navy)' }}>
                  {['Username','Nom','Spécialité','Rôle','Action'].map(h => (
                    <th key={h} style={{ padding:'8px 10px', textAlign:'left', color:'#fff', fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {approved.map(p => (
                  <tr key={p.id} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ padding:'10px', fontWeight:600, color:'var(--blue)' }}>@{p.username || '—'}</td>
                    <td style={{ padding:'10px' }}>{p.full_name || '—'}</td>
                    <td style={{ padding:'10px' }}>
                      <select value={p.specialty || ''} onChange={e => updateSpecialty(p.id, e.target.value)}
                        style={{ padding:'4px 8px', fontSize:12, border:'1px solid var(--border-md)', borderRadius:'var(--rsm)' }}>
                        <option value="">—</option>
                        {SPECIALTIES.map(s => <option key={s} value={s}>{t(s)}</option>)}
                      </select>
                    </td>
                    <td style={{ padding:'10px' }}>
                      <select value={p.role || 'doctor'} onChange={e => updateRole(p.id, e.target.value)}
                        style={{ padding:'4px 8px', fontSize:12, border:'1px solid var(--border-md)', borderRadius:'var(--rsm)' }}>
                        <option value="doctor">Médecin</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td style={{ padding:'10px' }}>
                      <button className="btn btn-xs btn-danger" onClick={() => revokeAccess(p.id)}>Révoquer</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  )
}

function PendingRow({ profile, t, onApprove, onReject }) {
  const [specialty, setSpecialty] = useState('medecineGenerale')

  return (
    <div style={{
      display:'flex', alignItems:'center', gap:12, padding:'12px 14px',
      background:'var(--orange-bg)', border:'1px solid var(--orange-bd)',
      borderRadius:'var(--rsm)', marginBottom:8
    }}>
      <div style={{
        width:36, height:36, borderRadius:'50%', background:'var(--blue)',
        display:'flex', alignItems:'center', justifyContent:'center',
        color:'#fff', fontSize:14, fontWeight:700, flexShrink:0
      }}>
        {(profile.username || 'U').charAt(0).toUpperCase()}
      </div>
      <div style={{ flex:1 }}>
        <div style={{ fontWeight:600, fontSize:13 }}>@{profile.username || '—'}</div>
        <div style={{ fontSize:11, color:'var(--muted)', marginTop:2 }}>
          Demande reçue le {new Date(profile.created_at).toLocaleDateString('fr-FR')}
        </div>
      </div>
      <select value={specialty} onChange={e => setSpecialty(e.target.value)}
        style={{ padding:'6px 10px', fontSize:12, border:'1px solid var(--border-md)', borderRadius:'var(--rsm)' }}>
        {['neurologie','kinesitherapie','gynecologie','cardiologie','pneumologie','traumatologie','ophtalmologie','medecineGenerale'].map(s => (
          <option key={s} value={s}>{t(s)}</option>
        ))}
      </select>
      <button className="btn btn-primary btn-sm" onClick={() => onApprove(profile.id, specialty)}>✓ Approuver</button>
      <button className="btn btn-sm btn-danger" onClick={() => onReject(profile.id)}>✕ Refuser</button>
    </div>
  )
}
