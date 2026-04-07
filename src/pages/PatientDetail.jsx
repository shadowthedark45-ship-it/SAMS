import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'
import { exportPatientPDF } from '../lib/pdf'

const VITAL_DEFS = {
  fc:   { label:'FC', unit:'bpm', ok:[60,100], warn:[45,130] },
  spo2: { label:'SpO2', unit:'%', okMin:95, warnMin:90, lowMode:true },
  temp: { label:'Temp.', unit:'°C', ok:[36.1,37.2], warn:[35.5,38.5] },
  fr:   { label:'FR', unit:'c/min', ok:[12,20], warn:[8,30] },
  glyc: { label:'Glyc.', unit:'g/L', ok:[0.70,1.10], warn:[0.50,2.00] },
}

function evalVital(key, val) {
  const n = parseFloat(val)
  if (isNaN(n)) return 'neutral'
  const d = VITAL_DEFS[key]
  if (!d) return 'neutral'
  if (d.lowMode) return n >= d.okMin ? 'ok' : n >= d.warnMin ? 'warn' : 'bad'
  if (n >= d.ok[0] && n <= d.ok[1]) return 'ok'
  if (n >= d.warn[0] && n <= d.warn[1]) return 'warn'
  return 'bad'
}

function evalPA(sys, dia) {
  const s = parseFloat(sys), d = parseFloat(dia)
  const ss = isNaN(s) ? 'ok' : s >= 90 && s <= 130 ? 'ok' : s >= 80 && s <= 150 ? 'warn' : 'bad'
  const ds = isNaN(d) ? 'ok' : d >= 60 && d <= 85 ? 'ok' : d >= 50 && d <= 95 ? 'warn' : 'bad'
  return ss === 'bad' || ds === 'bad' ? 'bad' : ss === 'warn' || ds === 'warn' ? 'warn' : 'ok'
}

const stateColors = { ok:['var(--green-bg)','var(--green)'], warn:['var(--orange-bg)','var(--orange)'], bad:['var(--red-bg)','var(--red)'], neutral:['#f5f7f9','var(--muted)'] }

export default function PatientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, profile } = useApp()
  const [patient, setPatient] = useState(null)
  const [tab, setTab] = useState('identite')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [vitals, setVitals] = useState({ fc:'', spo2:'', temp:'', fr:'', glyc:'', pas:'', pad:'' })
  const [vitalsHistory, setVitalsHistory] = useState([])
  const [consultations, setConsultations] = useState([])
  const [newConsult, setNewConsult] = useState('')
  const [newConsultTitle, setNewConsultTitle] = useState('')
  const [tagInputs, setTagInputs] = useState({ allergies:'', history:'' })
  const [rxForm, setRxForm] = useState({ medication:'', dosage:'' })
  const [imaging, setImaging] = useState([])
  const [imgForm, setImgForm] = useState({ type:'Radiographie', zone:'', report:'', conclusion:'' })

  useEffect(() => { fetchAll() }, [id])

  async function fetchAll() {
    setLoading(true)
    const { data: p } = await supabase.from('patients').select('*').eq('id', id).single()
    setPatient(p)
    const { data: vh } = await supabase.from('vitals_records').select('*').eq('patient_id', id).order('recorded_at', { ascending: false })
    setVitalsHistory(vh || [])
    const { data: cons } = await supabase.from('consultations').select('*, profiles(full_name)').eq('patient_id', id).order('created_at', { ascending: false })
    setConsultations(cons || [])
    const { data: img } = await supabase.from('imaging').select('*').eq('patient_id', id).order('created_at', { ascending: false })
    setImaging(img || [])
    setLoading(false)
  }

  function showToast(msg, type='success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  async function savePatient() {
    setSaving(true)
    const { error } = await supabase.from('patients').update({
      first_name: patient.first_name, last_name: patient.last_name,
      dob: patient.dob, sex: patient.sex, blood_type: patient.blood_type,
      phone: patient.phone, emergency_contact: patient.emergency_contact,
      specialty: patient.specialty, notes: patient.notes,
      allergies: patient.allergies, history: patient.history,
      prescriptions: patient.prescriptions,
    }).eq('id', id)
    setSaving(false)
    if (error) showToast(error.message, 'error')
    else showToast(t('patientSaved'))
  }

  async function deletePatient() {
    if (!confirm(t('confirmDelete'))) return
    await supabase.from('patients').delete().eq('id', id)
    navigate('/patients')
  }

  async function recordVitals() {
    const { error } = await supabase.from('vitals_records').insert([{
      patient_id: id, fc: vitals.fc || null, spo2: vitals.spo2 || null,
      temp: vitals.temp || null, fr: vitals.fr || null, glyc: vitals.glyc || null,
      pas: vitals.pas || null, pad: vitals.pad || null, recorded_by: profile?.id
    }])
    if (!error) { fetchAll(); showToast(t('recordVitals')) }
  }

  async function addConsultation() {
    if (!newConsult.trim()) return
    await supabase.from('consultations').insert([{
      patient_id: id, title: newConsultTitle || 'Consultation', content: newConsult,
      created_by: profile?.id
    }])
    setNewConsult(''); setNewConsultTitle('')
    fetchAll()
  }

  async function addImaging() {
    if (!imgForm.report.trim()) return
    await supabase.from('imaging').insert([{ patient_id: id, ...imgForm, created_by: profile?.id }])
    setImgForm({ type:'Radiographie', zone:'', report:'', conclusion:'' })
    fetchAll()
  }

  function addTag(field) {
    const val = tagInputs[field].trim()
    if (!val) return
    const arr = [...(patient[field] || []), val]
    setPatient(p => ({ ...p, [field]: arr }))
    setTagInputs(ti => ({ ...ti, [field]: '' }))
  }

  function removeTag(field, idx) {
    const arr = patient[field].filter((_, i) => i !== idx)
    setPatient(p => ({ ...p, [field]: arr }))
  }

  function addRx() {
    if (!rxForm.medication.trim()) return
    const arr = [...(patient.prescriptions || []), { ...rxForm }]
    setPatient(p => ({ ...p, prescriptions: arr }))
    setRxForm({ medication:'', dosage:'' })
  }

  function removeRx(idx) {
    const arr = patient.prescriptions.filter((_, i) => i !== idx)
    setPatient(p => ({ ...p, prescriptions: arr }))
  }

  function calcAge(dob) {
    if (!dob) return null
    const b = new Date(dob), n = new Date()
    let age = n.getFullYear() - b.getFullYear()
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--
    return age
  }

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>{t('loading')}</div>
  if (!patient) return <div style={{ color:'var(--red)', padding:40 }}>Patient introuvable.</div>

  const TABS = ['identite','constantes','suivi','imagerie']

  return (
    <div>
      {/* Header */}
      <div className="flex-between mb-3">
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button className="btn btn-sm" onClick={() => navigate('/patients')}>← {t('patients')}</button>
          <div>
            <h1 style={{ fontSize:20, fontWeight:700, color:'var(--navy)' }}>
              {patient.last_name?.toUpperCase()} {patient.first_name}
            </h1>
            <div style={{ color:'var(--muted)', fontSize:12 }}>
              {calcAge(patient.dob) ? `${calcAge(patient.dob)} ans · ` : ''}{t(patient.specialty) || '—'} · N° SAMS-{id.slice(-6).toUpperCase()}
            </div>
          </div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-sm" onClick={() => exportPatientPDF({
            ...patient, vitals_records: vitalsHistory
          }, profile)}>📄 {t('exportPDF')}</button>
          <button className="btn btn-sm btn-danger" onClick={deletePatient}>{t('delete')}</button>
          <button className="btn btn-primary btn-sm" onClick={savePatient} disabled={saving}>
            {saving ? '…' : '💾 ' + t('save')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(tb => (
          <button key={tb} className={`tab ${tab===tb?'active':''}`} onClick={() => setTab(tb)}>
            {t(tb === 'identite' ? 'profile' : tb === 'constantes' ? 'vitals' : tb === 'suivi' ? 'consultations' : 'imaging')}
          </button>
        ))}
      </div>

      {/* IDENTITÉ */}
      {tab === 'identite' && (
        <div>
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">Informations personnelles</span></div>
            <div className="card-body">
              <div className="grid2 mb-2">
                <div className="field"><label>{t('firstName')}</label><input value={patient.first_name || ''} onChange={e => setPatient(p=>({...p,first_name:e.target.value}))} /></div>
                <div className="field"><label>{t('lastName')}</label><input value={patient.last_name || ''} onChange={e => setPatient(p=>({...p,last_name:e.target.value}))} /></div>
              </div>
              <div className="grid3 mb-2">
                <div className="field"><label>{t('dob')}</label><input type="date" value={patient.dob||''} onChange={e => setPatient(p=>({...p,dob:e.target.value}))} /></div>
                <div className="field"><label>{t('age')}</label><div style={{ padding:'8px 10px', background:'var(--lblue)', borderRadius:'var(--rsm)', fontSize:13, fontWeight:600, color:'var(--navy)' }}>{calcAge(patient.dob) ?? '—'} ans</div></div>
                <div className="field"><label>{t('sex')}</label>
                  <select value={patient.sex||''} onChange={e => setPatient(p=>({...p,sex:e.target.value}))}>
                    <option value="M">{t('male')}</option><option value="F">{t('female')}</option><option value="A">{t('other')}</option>
                  </select>
                </div>
              </div>
              <div className="grid3 mb-2">
                <div className="field"><label>{t('bloodType')}</label>
                  <select value={patient.blood_type||''} onChange={e => setPatient(p=>({...p,blood_type:e.target.value}))}>
                    <option value="">—</option>
                    {['A+','A−','B+','B−','AB+','AB−','O+','O−'].map(g=><option key={g}>{g}</option>)}
                  </select>
                </div>
                <div className="field"><label>{t('phone')}</label><input value={patient.phone||''} onChange={e => setPatient(p=>({...p,phone:e.target.value}))} /></div>
                <div className="field"><label>{t('specialty')}</label>
                  <select value={patient.specialty||''} onChange={e => setPatient(p=>({...p,specialty:e.target.value}))}>
                    <option value="">—</option>
                    {SPECIALTIES.map(s=><option key={s} value={s}>{t(s)}</option>)}
                  </select>
                </div>
              </div>
              <div className="field mb-2"><label>{t('emergencyContact')}</label><input value={patient.emergency_contact||''} onChange={e => setPatient(p=>({...p,emergency_contact:e.target.value}))} /></div>
            </div>
          </div>

          {/* Allergies */}
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">{t('allergies')}</span></div>
            <div className="card-body">
              <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:8 }}>
                {(patient.allergies||[]).map((a,i) => (
                  <span key={i} className="tag tag-red">{a}<span className="tag-remove" onClick={()=>removeTag('allergies',i)}>×</span></span>
                ))}
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <input value={tagInputs.allergies} onChange={e=>setTagInputs(ti=>({...ti,allergies:e.target.value}))} placeholder={t('add') + '…'} onKeyDown={e=>e.key==='Enter'&&addTag('allergies')} style={{ flex:1 }} />
                <button className="btn btn-sm" onClick={()=>addTag('allergies')}>{t('add')}</button>
              </div>
            </div>
          </div>

          {/* Antécédents */}
          <div className="card">
            <div className="card-header"><span className="card-title">{t('history')}</span></div>
            <div className="card-body">
              <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:8 }}>
                {(patient.history||[]).map((a,i) => (
                  <span key={i} className="tag tag-blue">{a}<span className="tag-remove" onClick={()=>removeTag('history',i)}>×</span></span>
                ))}
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <input value={tagInputs.history} onChange={e=>setTagInputs(ti=>({...ti,history:e.target.value}))} placeholder={t('add') + '…'} onKeyDown={e=>e.key==='Enter'&&addTag('history')} style={{ flex:1 }} />
                <button className="btn btn-sm" onClick={()=>addTag('history')}>{t('add')}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONSTANTES */}
      {tab === 'constantes' && (
        <div>
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">{t('vitals')}</span></div>
            <div className="card-body">
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:14 }}>
                {Object.entries(VITAL_DEFS).map(([key, def]) => {
                  const st = evalVital(key, vitals[key])
                  const [bg, fc] = stateColors[st]
                  return (
                    <div key={key} style={{ border:`1px solid ${fc}33`, borderRadius:'var(--radius)', padding:12, background:bg, position:'relative' }}>
                      <div style={{ position:'absolute', top:10, right:10, width:8, height:8, borderRadius:'50%', background: st==='neutral'?'var(--muted)':fc }} />
                      <div style={{ fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'.07em', color:'var(--muted)', marginBottom:6 }}>{def.label}</div>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <input type="number" value={vitals[key]||''} onChange={e=>setVitals(v=>({...v,[key]:e.target.value}))}
                          style={{ flex:1, fontSize:16, fontWeight:700, border:'1px solid var(--border-md)', borderRadius:'var(--rsm)' }} placeholder="—" />
                        <span style={{ fontSize:11, color:'var(--muted)', whiteSpace:'nowrap' }}>{def.unit}</span>
                      </div>
                      {st !== 'neutral' && <div style={{ fontSize:10, fontWeight:600, color:fc, marginTop:4 }}>{t(st==='ok'?'normal':st==='warn'?'warning':'danger')}</div>}
                    </div>
                  )
                })}

                {/* PA */}
                {(() => {
                  const st = evalPA(vitals.pas, vitals.pad)
                  const [bg, fc] = stateColors[st]
                  return (
                    <div style={{ border:`1px solid ${fc}33`, borderRadius:'var(--radius)', padding:12, background:bg, position:'relative' }}>
                      <div style={{ position:'absolute', top:10, right:10, width:8, height:8, borderRadius:'50%', background: st==='neutral'?'var(--muted)':fc }} />
                      <div style={{ fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'.07em', color:'var(--muted)', marginBottom:6 }}>{t('vitalPA')}</div>
                      <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                        <input type="number" value={vitals.pas||''} onChange={e=>setVitals(v=>({...v,pas:e.target.value}))} placeholder="SYS" style={{ width:60, fontSize:14, fontWeight:700, border:'1px solid var(--border-md)', borderRadius:'var(--rsm)' }} />
                        <span style={{ fontWeight:700, color:'var(--muted)' }}>/</span>
                        <input type="number" value={vitals.pad||''} onChange={e=>setVitals(v=>({...v,pad:e.target.value}))} placeholder="DIA" style={{ width:60, fontSize:14, fontWeight:700, border:'1px solid var(--border-md)', borderRadius:'var(--rsm)' }} />
                        <span style={{ fontSize:11, color:'var(--muted)' }}>mmHg</span>
                      </div>
                      {st !== 'neutral' && <div style={{ fontSize:10, fontWeight:600, color:fc, marginTop:4 }}>{t(st==='ok'?'normal':st==='warn'?'warning':'danger')}</div>}
                    </div>
                  )
                })()}
              </div>
              <button className="btn btn-primary btn-sm" onClick={recordVitals}>📋 {t('recordVitals')}</button>
            </div>
          </div>

          {/* History */}
          <div className="card">
            <div className="card-header"><span className="card-title">{t('vitalsHistory')}</span></div>
            <div className="card-body">
              {vitalsHistory.length === 0 ? <div style={{ color:'var(--muted)', fontSize:13 }}>{t('noVitals')}</div> : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
                    <thead><tr style={{ background:'var(--navy)' }}>
                      {['Date','FC','SpO2','Temp.','FR','Glyc.','PA'].map(h => (
                        <th key={h} style={{ padding:'7px 10px', color:'#fff', fontWeight:500, textAlign:'center', fontSize:11 }}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {vitalsHistory.map(v => (
                        <tr key={v.id} style={{ borderBottom:'1px solid var(--border)' }}>
                          <td style={{ padding:'7px 10px', color:'var(--muted)', fontSize:11 }}>{new Date(v.recorded_at).toLocaleString('fr-FR')}</td>
                          {['fc','spo2','temp','fr','glyc'].map(k => {
                            const st = evalVital(k, v[k])
                            const [,fc] = stateColors[st]
                            return <td key={k} style={{ padding:'7px 10px', textAlign:'center', color: st==='neutral'?'var(--text)':fc, fontWeight: st!=='neutral'?600:400 }}>{v[k]||'—'}</td>
                          })}
                          <td style={{ padding:'7px 10px', textAlign:'center' }}>{v.pas&&v.pad?`${v.pas}/${v.pad}`:'—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUIVI */}
      {tab === 'suivi' && (
        <div>
          {/* Prescriptions */}
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">{t('prescriptions')}</span></div>
            <div className="card-body">
              {(patient.prescriptions||[]).map((rx, i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', background:'var(--lblue)', borderRadius:'var(--rsm)', marginBottom:6 }}>
                  <span style={{ fontWeight:600, flex:1 }}>{rx.medication}</span>
                  <span style={{ color:'var(--muted)', fontSize:12, flex:1 }}>{rx.dosage}</span>
                  <button className="btn btn-xs btn-danger" onClick={()=>removeRx(i)}>×</button>
                </div>
              ))}
              <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr auto', gap:8, marginTop:8 }}>
                <input value={rxForm.medication} onChange={e=>setRxForm(f=>({...f,medication:e.target.value}))} placeholder={t('medication')} />
                <input value={rxForm.dosage} onChange={e=>setRxForm(f=>({...f,dosage:e.target.value}))} placeholder={t('dosage')} />
                <button className="btn btn-primary btn-sm" onClick={addRx}>{t('add')}</button>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">{t('notes')}</span></div>
            <div className="card-body">
              <textarea value={patient.notes||''} onChange={e=>setPatient(p=>({...p,notes:e.target.value}))} rows={5} placeholder={t('addNote')} />
            </div>
          </div>

          {/* Consultations */}
          <div className="card">
            <div className="card-header"><span className="card-title">{t('consultations')}</span></div>
            <div className="card-body">
              {consultations.map(c => (
                <div key={c.id} style={{ border:'1px solid var(--border)', borderRadius:'var(--rsm)', overflow:'hidden', marginBottom:8 }}>
                  <div style={{ background:'var(--lblue)', padding:'8px 12px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontWeight:600, fontSize:13, color:'var(--navy)' }}>{c.title}</span>
                    <span style={{ fontSize:11, color:'var(--muted)' }}>{new Date(c.created_at).toLocaleDateString('fr-FR')} · {c.profiles?.full_name || '—'}</span>
                  </div>
                  <div style={{ padding:'10px 12px', fontSize:13, lineHeight:1.6, color:'var(--text)' }}>{c.content}</div>
                </div>
              ))}
              <div style={{ border:'1px dashed var(--border-md)', borderRadius:'var(--rsm)', padding:12, marginTop:8 }}>
                <div style={{ fontSize:11, fontWeight:600, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:8 }}>Nouvelle consultation</div>
                <input value={newConsultTitle} onChange={e=>setNewConsultTitle(e.target.value)} placeholder="Titre (ex: Consultation de suivi)" style={{ marginBottom:8 }} />
                <textarea value={newConsult} onChange={e=>setNewConsult(e.target.value)} rows={4} placeholder={t('addConsultation')} style={{ marginBottom:8 }} />
                <button className="btn btn-primary btn-sm" onClick={addConsultation}>{t('add')}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IMAGERIE */}
      {tab === 'imagerie' && (
        <div>
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">{t('imaging')}</span></div>
            <div className="card-body">
              {imaging.length === 0 && <div style={{ color:'var(--muted)', fontSize:13, marginBottom:12 }}>{t('noDocs')}</div>}
              {imaging.map(img => (
                <div key={img.id} style={{ background:'var(--lblue)', border:'1px solid var(--border-md)', borderRadius:'var(--rsm)', padding:'10px 12px', marginBottom:8 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontWeight:700, fontSize:12, textTransform:'uppercase', color:'var(--navy)' }}>{img.type} — {img.zone}</span>
                    <span style={{ fontSize:11, color:'var(--muted)' }}>{new Date(img.created_at).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div style={{ fontSize:13, lineHeight:1.6, marginBottom:4 }}>{img.report}</div>
                  {img.conclusion && (
                    <div style={{ background:'var(--navy)', color:'#fff', borderRadius:'var(--rsm)', padding:'4px 10px', fontSize:12, fontWeight:600, display:'inline-block' }}>
                      {t('conclusion')} : {img.conclusion}
                    </div>
                  )}
                </div>
              ))}
              <div className="divider" />
              <div style={{ fontSize:11, fontWeight:600, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>{t('addImaging')}</div>
              <div className="grid2 mb-2">
                <div className="field"><label>{t('examType')}</label>
                  <select value={imgForm.type} onChange={e=>setImgForm(f=>({...f,type:e.target.value}))}>
                    {['Radiographie','Scanner (TDM)','IRM','Échographie','Scintigraphie','Autre'].map(x=><option key={x}>{x}</option>)}
                  </select>
                </div>
                <div className="field"><label>{t('zone')}</label><input value={imgForm.zone} onChange={e=>setImgForm(f=>({...f,zone:e.target.value}))} placeholder="ex : thorax, crâne…" /></div>
              </div>
              <div className="field mb-2"><label>{t('report')}</label><textarea value={imgForm.report} onChange={e=>setImgForm(f=>({...f,report:e.target.value}))} rows={4} /></div>
              <div className="field mb-2"><label>{t('conclusion')}</label><input value={imgForm.conclusion} onChange={e=>setImgForm(f=>({...f,conclusion:e.target.value}))} /></div>
              <button className="btn btn-primary btn-sm" onClick={addImaging}>{t('add')}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  )
}
