import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { exportIndicatorPDF } from '../lib/pdf'

const INDICATOR_TYPES = ['bloodTest','medCert','sickLeave','ePrescription']
const ICONS = { bloodTest:'🩸', medCert:'📋', sickLeave:'🏥', ePrescription:'💊' }

export default function Indicators() {
  const { t, profile } = useApp()
  const [selected, setSelected] = useState(null)
  const [patients, setPatients] = useState([])
  const [patientId, setPatientId] = useState('')
  const [content, setContent] = useState('')
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    supabase.from('patients').select('id,first_name,last_name').order('last_name').then(({ data }) => setPatients(data || []))
  }, [])

  async function generate() {
    if (!patientId || !content) return
    setGenerating(true)
    const patient = patients.find(p => p.id === patientId)
    const { data: fullPatient } = await supabase.from('patients').select('*').eq('id', patientId).single()
    exportIndicatorPDF(selected, fullPatient, profile, { content })
    // Save to DB
    await supabase.from('indicators').insert([{
      patient_id: patientId, type: selected, content, created_by: profile?.id
    }])
    setGenerating(false)
    setContent('')
    setPatientId('')
    setSelected(null)
  }

  return (
    <div>
      <h1 style={{ fontSize:22, fontWeight:700, color:'var(--navy)', marginBottom:20 }}>{t('indicators')}</h1>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12, marginBottom:24 }}>
        {INDICATOR_TYPES.map(type => (
          <div key={type}
            onClick={() => setSelected(type)}
            style={{
              background: selected===type ? 'var(--navy)' : 'var(--surface)',
              border: selected===type ? '2px solid var(--blue)' : '1px solid var(--border-md)',
              borderRadius:'var(--radius)', padding:'18px 20px', cursor:'pointer',
              transition:'all .15s', display:'flex', alignItems:'center', gap:14
            }}
          >
            <span style={{ fontSize:28 }}>{ICONS[type]}</span>
            <div>
              <div style={{ fontWeight:600, fontSize:14, color: selected===type ? '#fff' : 'var(--navy)' }}>{t(type)}</div>
              <div style={{ fontSize:12, color: selected===type ? 'rgba(255,255,255,0.6)' : 'var(--muted)', marginTop:2 }}>
                {type==='bloodTest' && 'Demande d\'analyse biologique'}
                {type==='medCert' && 'Attestation médicale officielle'}
                {type==='sickLeave' && 'Arrêt de travail signé'}
                {type==='ePrescription' && 'Ordonnance numérique sécurisée'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="card">
          <div className="card-header"><span className="card-title">{t('generateDoc')} — {t(selected)}</span></div>
          <div className="card-body">
            <div className="field mb-2">
              <label>Patient</label>
              <select value={patientId} onChange={e => setPatientId(e.target.value)}>
                <option value="">— Sélectionner un patient —</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.last_name?.toUpperCase()} {p.first_name}</option>)}
              </select>
            </div>
            <div className="field mb-2">
              <label>Contenu du document</label>
              <textarea value={content} onChange={e => setContent(e.target.value)} rows={8}
                placeholder={
                  selected==='bloodTest' ? 'Prescrire : NFS, CRP, glycémie, ionogramme…' :
                  selected==='medCert' ? 'Je soussigné(e), Dr. [Nom], certifie avoir examiné le patient…' :
                  selected==='sickLeave' ? 'Arrêt de travail du [date] au [date] pour motif de…' :
                  'Médicament — posologie\nMédicament — posologie'
                }
              />
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn btn-primary" onClick={generate} disabled={!patientId || !content || generating}>
                {generating ? '…' : '📄 ' + t('exportPDF')}
              </button>
              <button className="btn" onClick={() => setSelected(null)}>{t('cancel')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
