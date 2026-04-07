import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'

export default function Profile() {
  const { t, profile, user } = useApp()
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    specialty: profile?.specialty || '',
    role: profile?.role || 'doctor',
  })
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwError, setPwError] = useState('')

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  async function saveProfile() {
    setSaving(true)
    const { error } = await supabase.from('profiles').update({
      full_name: form.full_name,
      specialty: form.specialty,
      role: form.role,
    }).eq('id', user.id)
    setSaving(false)
    if (error) showToast(error.message, 'error')
    else showToast(t('patientSaved'))
  }

  async function changePassword() {
    setPwError('')
    if (pwForm.next !== pwForm.confirm) { setPwError('Les mots de passe ne correspondent pas.'); return }
    if (pwForm.next.length < 6) { setPwError('Minimum 6 caractères.'); return }
    const { error } = await supabase.auth.updateUser({ password: pwForm.next })
    if (error) setPwError(error.message)
    else { showToast('Mot de passe mis à jour.'); setPwForm({ current:'', next:'', confirm:'' }) }
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize:22, fontWeight:700, color:'var(--navy)', marginBottom:20 }}>{t('profile')}</h1>

      {/* Identity card */}
      <div className="card mb-2">
        <div className="card-header"><span className="card-title">Informations du praticien</span></div>
        <div className="card-body">
          {/* Avatar */}
          <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:20 }}>
            <div style={{
              width:60, height:60, borderRadius:'50%', background:'var(--blue)',
              display:'flex', alignItems:'center', justifyContent:'center',
              color:'#fff', fontSize:22, fontWeight:700, flexShrink:0
            }}>
              {(form.full_name || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight:600, fontSize:15, color:'var(--navy)' }}>{form.full_name || '—'}</div>
              <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>{user?.email}</div>
              <span className="pill pill-blue" style={{ marginTop:4, display:'inline-block' }}>
                {t(form.specialty) || t('doctor')}
              </span>
            </div>
          </div>

          <div className="field mb-2">
            <label>Nom complet</label>
            <input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Dr. Prénom Nom" />
          </div>
          <div className="grid2 mb-2">
            <div className="field">
              <label>{t('specialty')}</label>
              <select value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))}>
                <option value="">—</option>
                {SPECIALTIES.map(s => <option key={s} value={s}>{t(s)}</option>)}
              </select>
            </div>
            <div className="field">
              <label>{t('role')}</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="doctor">{t('doctor')}</option>
                <option value="admin">{t('admin')}</option>
              </select>
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={saveProfile} disabled={saving}>
            {saving ? '…' : '💾 ' + t('save')}
          </button>
        </div>
      </div>

      {/* Password */}
      <div className="card">
        <div className="card-header"><span className="card-title">Sécurité — Mot de passe</span></div>
        <div className="card-body">
          <div className="field mb-2">
            <label>Nouveau mot de passe</label>
            <input type="password" value={pwForm.next} onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))} />
          </div>
          <div className="field mb-2">
            <label>Confirmer le mot de passe</label>
            <input type="password" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} />
          </div>
          {pwError && <div style={{ color:'var(--red)', fontSize:12, marginBottom:8 }}>{pwError}</div>}
          <button className="btn btn-primary btn-sm" onClick={changePassword}>Modifier</button>
        </div>
      </div>

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  )
}
