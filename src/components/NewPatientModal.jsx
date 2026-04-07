import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'

export default function NewPatientModal({ onClose, onCreated }) {
  const { t, profile } = useApp()
  const [form, setForm] = useState({ first_name:'', last_name:'', dob:'', sex:'M', blood_type:'', phone:'', emergency_contact:'', specialty: profile?.specialty || '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.first_name || !form.last_name) { setError('Prénom et nom obligatoires.'); return }
    setLoading(true)
    const { data, error: err } = await supabase.from('patients').insert([{
      ...form,
      allergies: [], history: [], prescriptions: [], notes: '',
      created_by: profile?.id
    }]).select().single()
    if (err) { setError(err.message); setLoading(false); return }
    onCreated(data.id)
  }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:540 }}>
        <div className="modal-title">+ {t('newPatient')}</div>
        <form onSubmit={handleSubmit}>
          <div className="grid2 mb-2">
            <div className="field"><label>{t('firstName')}</label><input value={form.first_name} onChange={e => set('first_name', e.target.value)} required /></div>
            <div className="field"><label>{t('lastName')}</label><input value={form.last_name} onChange={e => set('last_name', e.target.value)} required /></div>
          </div>
          <div className="grid3 mb-2">
            <div className="field"><label>{t('dob')}</label><input type="date" value={form.dob} onChange={e => set('dob', e.target.value)} /></div>
            <div className="field"><label>{t('sex')}</label>
              <select value={form.sex} onChange={e => set('sex', e.target.value)}>
                <option value="M">{t('male')}</option>
                <option value="F">{t('female')}</option>
                <option value="A">{t('other')}</option>
              </select>
            </div>
            <div className="field"><label>{t('bloodType')}</label>
              <select value={form.blood_type} onChange={e => set('blood_type', e.target.value)}>
                <option value="">—</option>
                {['A+','A−','B+','B−','AB+','AB−','O+','O−'].map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <div className="grid2 mb-2">
            <div className="field"><label>{t('phone')}</label><input value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div className="field"><label>{t('emergencyContact')}</label><input value={form.emergency_contact} onChange={e => set('emergency_contact', e.target.value)} /></div>
          </div>
          <div className="field mb-2"><label>{t('specialty')}</label>
            <select value={form.specialty} onChange={e => set('specialty', e.target.value)}>
              <option value="">—</option>
              {SPECIALTIES.map(s => <option key={s} value={s}>{t(s)}</option>)}
            </select>
          </div>
          {error && <div style={{ color:'var(--red)', fontSize:12, marginBottom:8 }}>{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>{t('cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? '…' : t('save')}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
