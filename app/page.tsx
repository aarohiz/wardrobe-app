'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase, WardrobeItem, DayPlan } from '@/lib/supabase'
import styles from './page.module.css'

const CAT_EMOJI: Record<string, string> = {
  top: '👕', bottom: '👖', outerwear: '🧥', shoes: '👟',
  jewelry: '💍', accessories: '👜', dress: '👗',
}

const COLOR_HEX: Record<string, string> = {
  black: '#1a1a1a', white: '#f5f5f5', navy: '#1e3a5f', gray: '#888',
  beige: '#c8b99a', brown: '#6b3f1f', red: '#c0392b', burgundy: '#6d1a2a',
  pink: '#e8789a', orange: '#e07027', yellow: '#e8c13a', green: '#2d7a4a',
  olive: '#5c6b3a', blue: '#2d6aa0', purple: '#6b3fa0', gold: '#c9a227',
  silver: '#b0b7c0', multicolor: 'linear-gradient(90deg,red,orange,yellow,green,blue,purple)',
}

const ALL_COLORS = Object.keys(COLOR_HEX)
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getWeekDays() {
  const today = new Date()
  const dow = today.getDay()
  const monday = new Date(today)
  monday.setDate(today.getDate() - dow + (dow === 0 ? -6 : 1))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

type Page = 'closet' | 'planner'

export default function App() {
  const [page, setPage] = useState<Page>('closet')
  const [items, setItems] = useState<WardrobeItem[]>([])
  const [plans, setPlans] = useState<Record<string, DayPlan>>({})
  const [loading, setLoading] = useState(true)

  // Closet state
  const [tabFilter, setTabFilter] = useState('all')
  const [formalityFilter, setFormalityFilter] = useState('all')
  const [showUpload, setShowUpload] = useState(false)

  // Upload form
  const [uploadName, setUploadName] = useState('')
  const [uploadCat, setUploadCat] = useState('')
  const [uploadColors, setUploadColors] = useState<string[]>(['black'])
  const [uploadFormality, setUploadFormality] = useState<string[]>(['casual'])
  const [uploadSeason, setUploadSeason] = useState<string[]>(['all season'])
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadPreview, setUploadPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Planner state
  const [dayModalKey, setDayModalKey] = useState<string | null>(null)
  const [dayRemote, setDayRemote] = useState(false)
  const [dayOffice, setDayOffice] = useState(false)
  const [dayMeeting, setDayMeeting] = useState(false)
  const [daySelectedItems, setDaySelectedItems] = useState<string[]>([])

  // Notification
  const [notif, setNotif] = useState<string | null>(null)

  const showNotif = (msg: string) => {
    setNotif(msg)
    setTimeout(() => setNotif(null), 3000)
  }

  useEffect(() => {
    async function load() {
      const [itemsRes, plansRes] = await Promise.all([
        fetch('/api/items').then(r => r.json()),
        fetch('/api/plans').then(r => r.json()),
      ])
      setItems(itemsRes)
      setPlans(plansRes)
      setLoading(false)
    }
    load()
  }, [])

  const filteredItems = items.filter(i => {
    if (tabFilter !== 'all' && i.category !== tabFilter) return false
    if (formalityFilter !== 'all' && !i.formality.includes(formalityFilter)) return false
    return true
  })

  function handleFile(file: File) {
    setUploadFile(file)
    const reader = new FileReader()
    reader.onload = e => setUploadPreview(e.target?.result as string)
    reader.readAsDataURL(file)
    if (!uploadName) setUploadName(file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '))
  }

  function toggleColor(c: string) {
    setUploadColors(prev =>
      prev.includes(c) ? (prev.length > 1 ? prev.filter(x => x !== c) : prev) : [...prev, c]
    )
  }

  function toggleChip(val: string, setter: React.Dispatch<React.SetStateAction<string[]>>) {
    setter(prev => prev.includes(val) ? prev.filter(x => x !== val) : [...prev, val])
  }

  async function saveItem() {
    if (!uploadName.trim() || !uploadCat) return showNotif('Fill in name and category')
    setUploading(true)
    try {
      let image_path = null
      let image_url = null

      if (uploadFile) {
        const ext = uploadFile.name.split('.').pop()
        const path = `items/${Date.now()}.${ext}`
        const { error: storageErr } = await supabase.storage
          .from('wardrobe')
          .upload(path, uploadFile, { contentType: uploadFile.type })
        if (storageErr) throw storageErr
        const { data: urlData } = supabase.storage.from('wardrobe').getPublicUrl(path)
        image_path = path
        image_url = urlData.publicUrl
      }

      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: uploadName.trim(), category: uploadCat,
          colors: uploadColors, formality: uploadFormality,
          season: uploadSeason, image_path, image_url,
        }),
      })
      const newItem = await res.json()
      setItems(prev => [newItem, ...prev])
      setShowUpload(false)
      resetUploadForm()
      showNotif(`"${newItem.name}" added to your closet`)
    } catch (e) {
      console.error(e)
      showNotif('Upload failed — check your Supabase config')
    }
    setUploading(false)
  }

  function resetUploadForm() {
    setUploadName(''); setUploadCat(''); setUploadColors(['black'])
    setUploadFormality(['casual']); setUploadSeason(['all season'])
    setUploadFile(null); setUploadPreview(null)
  }

  async function deleteItem(id: string) {
    await fetch(`/api/items/${id}`, { method: 'DELETE' })
    setItems(prev => prev.filter(i => i.id !== id))
    showNotif('Item removed')
  }

  function openDayModal(key: string) {
    const p = plans[key]
    setDayRemote(p?.is_remote ?? false)
    setDayOffice(p?.is_office ?? false)
    setDayMeeting(p?.has_meeting ?? false)
    setDaySelectedItems(p?.item_ids ?? [])
    setDayModalKey(key)
  }

  function toggleDayItem(id: string) {
    setDaySelectedItems(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function saveDayPlan() {
    if (!dayModalKey) return
    const res = await fetch('/api/plans', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        day_key: dayModalKey,
        item_ids: daySelectedItems,
        is_remote: dayRemote,
        is_office: dayOffice,
        has_meeting: dayMeeting,
        note: null,
      }),
    })
    const plan = await res.json()
    setPlans(prev => ({ ...prev, [dayModalKey]: plan }))
    setDayModalKey(null)
    showNotif('Outfit saved!')
  }

  const weekDays = getWeekDays()

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <p style={{ color: 'var(--text2)' }}>Loading your wardrobe…</p>
      </div>
    )
  }

  return (
    <div className={styles.app}>
      <nav className={styles.sidebar}>
        <div className={styles.sidebarTop}>
          <p className={styles.sidebarTitle}>Wardrobe</p>
          {(['closet', 'planner'] as Page[]).map(p => (
            <button
              key={p}
              className={`${styles.navItem} ${page === p ? styles.active : ''}`}
              onClick={() => setPage(p)}
            >
              {p === 'closet' ? '👗' : '📅'}&nbsp;
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
        <div className={styles.sidebarFooter}>
          <p style={{ fontSize: 11, color: 'var(--text3)' }}>📍 San Jose, CA</p>
          <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{items.length} items</p>
        </div>
      </nav>

      <main className={styles.main}>

        {/* ── CLOSET ── */}
        {page === 'closet' && (
          <div className={styles.page}>
            <div className={styles.pageHeader}>
              <div>
                <h1>My Closet</h1>
                <p style={{ color: 'var(--text2)', marginTop: 2 }}>Upload and tag your clothes and jewelry</p>
              </div>
              <button className={styles.btnPrimary} onClick={() => setShowUpload(true)}>+ Add Item</button>
            </div>

            <div className={styles.statsRow}>
              {[
                { label: 'Total', val: items.length },
                { label: 'Clothing', val: items.filter(i => ['top','bottom','dress','outerwear'].includes(i.category)).length },
                { label: 'Jewelry', val: items.filter(i => i.category === 'jewelry').length },
                { label: 'Other', val: items.filter(i => ['accessories','shoes'].includes(i.category)).length },
              ].map(s => (
                <div key={s.label} className={styles.statCard}>
                  <p className={styles.statLabel}>{s.label}</p>
                  <p className={styles.statValue}>{s.val}</p>
                </div>
              ))}
            </div>

            <div className={styles.tabRow}>
              {['all','top','bottom','outerwear','shoes','jewelry','accessories','dress'].map(t => (
                <button key={t} className={`${styles.tabBtn} ${tabFilter === t ? styles.tabActive : ''}`} onClick={() => setTabFilter(t)}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            <div className={styles.filterBar}>
              <span style={{ fontSize: 12, color: 'var(--text2)' }}>Formality:</span>
              {['all','casual','smart casual','business','formal'].map(f => (
                <button key={f} className={`${styles.chip} ${formalityFilter === f ? styles.chipActive : ''}`} onClick={() => setFormalityFilter(f)}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {filteredItems.length === 0 ? (
              <div className={styles.emptyState}>
                <span style={{ fontSize: 40, display: 'block', marginBottom: 12 }}>👗</span>
                <p>{items.length === 0 ? 'Your closet is empty — add your first item' : 'No items match this filter'}</p>
              </div>
            ) : (
              <div className={styles.closetGrid}>
                {filteredItems.map(item => (
                  <div key={item.id} className={styles.itemCard}>
                    <div className={styles.itemImg}>
                      {item.image_url
                        ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        : <span style={{ fontSize: 36, opacity: 0.5 }}>{CAT_EMOJI[item.category] || '📦'}</span>
                      }
                      <button className={styles.deleteBtn} onClick={() => deleteItem(item.id)} title="Remove">×</button>
                    </div>
                    <div className={styles.itemInfo}>
                      <p className={styles.itemName}>{item.name}</p>
                      <div className={styles.itemTags}>
                        {item.colors.slice(0, 2).map(c => (
                          <span key={c} className={styles.tag}>
                            <span className={styles.colorDot} style={{ background: COLOR_HEX[c] || c }} />
                            {c}
                          </span>
                        ))}
                        {item.formality[0] && <span className={styles.tag}>{item.formality[0]}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── PLANNER ── */}
        {page === 'planner' && (
          <div className={styles.page}>
            <div className={styles.pageHeader}>
              <div>
                <h1>Week Planner</h1>
                <p style={{ color: 'var(--text2)', marginTop: 2 }}>Plan outfits for each day</p>
              </div>
            </div>

            <div className={styles.weekGrid}>
              {weekDays.map((d, i) => {
                const key = d.toDateString()
                const plan = plans[key]
                const isToday = d.toDateString() === new Date().toDateString()
                const outfitItems = (plan?.item_ids || []).map(id => items.find(x => x.id === id)).filter(Boolean) as WardrobeItem[]

                return (
                  <div key={key} className={`${styles.dayCard} ${isToday ? styles.today : ''}`}>
                    <p className={styles.dayName}>{DAY_NAMES[i]}</p>
                    <p className={styles.dayDate}>{d.getDate()}</p>
                    <div className={styles.dayFlags}>
                      {plan?.is_remote && <span className={`${styles.flag} ${styles.flagRemote}`}>Remote</span>}
                      {plan?.is_office && <span className={`${styles.flag} ${styles.flagOffice}`}>Office</span>}
                      {plan?.has_meeting && <span className={`${styles.flag} ${styles.flagMeeting}`}>⭐ Meeting</span>}
                    </div>
                    {outfitItems.length > 0 ? (
                      <>
                        <div className={styles.outfitThumbs}>
                          {outfitItems.map(item => (
                            <div key={item.id} className={styles.outfitThumb}>
                              {item.image_url
                                ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                : <span style={{ fontSize: 16 }}>{CAT_EMOJI[item.category] || '📦'}</span>
                              }
                            </div>
                          ))}
                        </div>
                        <button className={styles.planBtn} onClick={() => openDayModal(key)}>Edit</button>
                      </>
                    ) : (
                      <button className={styles.planBtn} onClick={() => openDayModal(key)}>+ Plan outfit</button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </main>

      {/* Upload Modal */}
      {showUpload && (
        <div className={styles.overlay} onClick={() => setShowUpload(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <p className={styles.modalTitle}>Add Wardrobe Item</p>
              <button className={styles.modalClose} onClick={() => setShowUpload(false)}>×</button>
            </div>

            {uploadPreview ? (
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <img src={uploadPreview} alt="preview" style={{ maxHeight: 120, borderRadius: 8, border: '0.5px solid var(--border)' }} />
                <button style={{ display: 'block', margin: '8px auto 0', fontSize: 12, color: 'var(--text2)', background: 'none', border: 'none' }} onClick={() => { setUploadPreview(null); setUploadFile(null) }}>
                  Change image
                </button>
              </div>
            ) : (
              <div
                className={styles.dropZone}
                onClick={() => fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
              >
                <span style={{ fontSize: 28, display: 'block', marginBottom: 8 }}>☁️</span>
                <p>Click or drag a PNG / JPG here</p>
                <small>Max 50 MB · transparent PNGs work best</small>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
              </div>
            )}

            <div className={styles.formGroup} style={{ marginTop: 12 }}>
              <label>Name *</label>
              <input className={styles.input} value={uploadName} onChange={e => setUploadName(e.target.value)} placeholder="e.g. Navy blazer" />
            </div>
            <div className={styles.formGroup}>
              <label>Category *</label>
              <select className={styles.select} value={uploadCat} onChange={e => setUploadCat(e.target.value)}>
                <option value="">Select…</option>
                {['top','bottom','outerwear','shoes','jewelry','accessories','dress'].map(c => (
                  <option key={c} value={c}>{CAT_EMOJI[c]} {c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label>Color(s)</label>
              <div className={styles.colorPicker}>
                {ALL_COLORS.map(c => (
                  <button key={c} title={c}
                    className={`${styles.colorSwatch} ${uploadColors.includes(c) ? styles.swatchActive : ''}`}
                    style={{ background: COLOR_HEX[c] }}
                    onClick={() => toggleColor(c)}
                  />
                ))}
              </div>
            </div>
            <div className={styles.formGroup}>
              <label>Formality</label>
              <div className={styles.chipRow}>
                {['casual','smart casual','business','formal'].map(f => (
                  <button key={f} className={`${styles.chip} ${uploadFormality.includes(f) ? styles.chipActive : ''}`} onClick={() => toggleChip(f, setUploadFormality)}>{f}</button>
                ))}
              </div>
            </div>
            <div className={styles.formGroup}>
              <label>Season</label>
              <div className={styles.chipRow}>
                {['all season','spring','summer','fall','winter'].map(s => (
                  <button key={s} className={`${styles.chip} ${uploadSeason.includes(s) ? styles.chipActive : ''}`} onClick={() => toggleChip(s, setUploadSeason)}>{s}</button>
                ))}
              </div>
            </div>
            <button className={styles.btnPrimary} style={{ width: '100%', marginTop: 16 }} onClick={saveItem} disabled={uploading}>
              {uploading ? 'Saving…' : 'Save Item'}
            </button>
          </div>
        </div>
      )}

      {/* Day Plan Modal */}
      {dayModalKey && (
        <div className={styles.overlay} onClick={() => setDayModalKey(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <p className={styles.modalTitle}>
                Plan Outfit — {new Date(dayModalKey).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </p>
              <button className={styles.modalClose} onClick={() => setDayModalKey(null)}>×</button>
            </div>

            <Toggle label="🏠 Working remote" value={dayRemote} onChange={setDayRemote} />
            <Toggle label="🏢 In office" value={dayOffice} onChange={setDayOffice} />
            <Toggle label="⭐ Important meeting" value={dayMeeting} onChange={setDayMeeting} accent />

            <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 8 }}>
              Pick items
            </p>
            {items.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text2)' }}>Add items to your closet first.</p>
            ) : (
              <div className={styles.itemPickerGrid}>
                {items.map(item => (
                  <div
                    key={item.id}
                    className={`${styles.pickerItem} ${daySelectedItems.includes(item.id) ? styles.pickerSelected : ''}`}
                    onClick={() => toggleDayItem(item.id)}
                  >
                    <div className={styles.pickerThumb}>
                      {item.image_url
                        ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        : <span style={{ fontSize: 20 }}>{CAT_EMOJI[item.category] || '📦'}</span>
                      }
                    </div>
                    <p className={styles.pickerName}>{item.name}</p>
                  </div>
                ))}
              </div>
            )}

            <button className={styles.btnPrimary} style={{ width: '100%', marginTop: 4 }} onClick={saveDayPlan}>
              Save Outfit
            </button>
          </div>
        </div>
      )}

      {notif && <div className={styles.notif}>✓ {notif}</div>}
    </div>
  )
}

function Toggle({ label, value, onChange, accent }: {
  label: string; value: boolean; onChange: (v: boolean) => void; accent?: boolean
}) {
  return (
    <div className={styles.toggleRow} style={accent ? { borderColor: '#c9a227' } : undefined}>
      <span style={{ fontSize: 13 }}>{label}</span>
      <button
        className={`${styles.toggle} ${value ? styles.toggleOn : ''}`}
        onClick={() => onChange(!value)}
        aria-checked={value}
        role="switch"
      />
    </div>
  )
}
