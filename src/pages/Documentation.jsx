import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/AppContext'
import { SPECIALTIES } from '../i18n/translations'

export default function Documentation() {
  const { t, profile } = useApp()
  const [docs, setDocs] = useState([])
  const [filter, setFilter] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [selected, setSelected] = useState(null)
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ title:'', specialty:'', content:'', category:'' })
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchDocs() }, [filter, specialty])

  async function fetchDocs() {
    setLoading(true)
    let q = supabase.from('documentation').select('*').order('created_at', { ascending:false })
    if (filter) q = q.ilike('title', `%${filter}%`)
    if (specialty) q = q.eq('specialty', specialty)
    const { data } = await q
    setDocs(data || [])
    setLoading(false)
  }

  async function saveDoc() {
    if (!form.title || !form.content) return
    await supabase.from('documentation').insert([{ ...form, created_by: profile?.id }])
    setShowNew(false)
    setForm({ title:'', specialty:'', content:'', category:'' })
    fetchDocs()
  }

  return (
    <div>
      <div className="flex-between mb-3">
        <h1 style={{ fontSize:22, fontWeight:700, color:'var(--navy)' }}>{t('documentation')}</h1>
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ Nouveau document</button>
      </div>

      <div className="flex gap-2 mb-3">
        <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder={t('search')} style={{ maxWidth:280 }} />
        <select value={specialty} onChange={e=>setSpecialty(e.target.value)} style={{ maxWidth:200 }}>
          <option value="">{t('specialties')}</option>
          {SPECIALTIES.map(s=><option key={s} value={s}>{t(s)}</option>)}
        </select>
        {(filter||specialty) && <button className="btn btn-sm" onClick={()=>{setFilter('');setSpecialty('')}}>✕</button>}
      </div>

      <div style={{ display:'grid', gridTemplateColumns: selected ? '1fr 1fr' : '1fr', gap:16 }}>
        {/* List */}
        <div>
          {loading ? <div style={{ color:'var(--muted)', padding:20 }}>{t('loading')}</div> :
            docs.length === 0 ? <div style={{ color:'var(--muted)', padding:20 }}>{t('noDocs')}</div> :
            docs.map(doc => (
              <div key={doc.id}
                onClick={() => setSelected(doc)}
                style={{
                  background: selected?.id===doc.id ? 'var(--lblue)' : 'var(--surface)',
                  border: selected?.id===doc.id ? '1px solid var(--blue)' : '1px solid var(--border)',
                  borderRadius:'var(--radius)', padding:'12px 14px', marginBottom:8,
                  cursor:'pointer', transition:'all .15s'
                }}
              >
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                  <div>
                    <div style={{ fontWeight:600, fontSize:13, color:'var(--navy)' }}>{doc.title}</div>
                    <div style={{ fontSize:11, color:'var(--muted)', marginTop:3 }}>
                      {doc.specialty ? t(doc.specialty) : 'Général'} {doc.category ? `· ${doc.category}` : ''}
                    </div>
                  </div>
                  <span style={{ fontSize:11, color:'var(--muted)', flexShrink:0 }}>{new Date(doc.created_at).toLocaleDateString('fr-FR')}</span>
                </div>
              </div>
            ))
          }
        </div>

        {/* Detail */}
        {selected && (
          <div className="card" style={{ alignSelf:'start' }}>
            <div className="card-header" style={{ justifyContent:'space-between' }}>
              <span className="card-title">{selected.title}</span>
              <button onClick={()=>setSelected(null)} style={{ background:'none', border:'none', color:'rgba(255,255,255,0.6)', cursor:'pointer', fontSize:16 }}>×</button>
            </div>
            <div className="card-body">
              <div style={{ display:'flex', gap:6, marginBottom:12 }}>
                {selected.specialty && <span className="pill pill-blue">{t(selected.specialty)}</span>}
                {selected.category && <span className="pill" style={{ background:'#f0f4f8', color:'var(--muted)' }}>{selected.category}</span>}
              </div>
              <div style={{ fontSize:13, lineHeight:1.8, color:'var(--text)', whiteSpace:'pre-wrap' }}>{selected.content}</div>
            </div>
          </div>
        )}
      </div>

      {showNew && (
        <div className="overlay" onClick={e=>e.target===e.currentTarget&&setShowNew(false)}>
          <div className="modal" style={{ maxWidth:560 }}>
            <div className="modal-title">Nouveau document</div>
            <div className="field mb-2"><label>Titre</label><input value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} /></div>
            <div className="grid2 mb-2">
              <div className="field"><label>{t('specialty')}</label>
                <select value={form.specialty} onChange={e=>setForm(f=>({...f,specialty:e.target.value}))}>
                  <option value="">Général</option>
                  {SPECIALTIES.map(s=><option key={s} value={s}>{t(s)}</option>)}
                </select>
              </div>
              <div className="field"><label>Catégorie</label><input value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} placeholder="ex: Protocole, Référence…" /></div>
            </div>
            <div className="field mb-2"><label>Contenu</label><textarea value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))} rows={10} /></div>
            <div className="modal-actions">
              <button className="btn" onClick={()=>setShowNew(false)}>{t('cancel')}</button>
              <button className="btn btn-primary" onClick={saveDoc}>{t('save')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
