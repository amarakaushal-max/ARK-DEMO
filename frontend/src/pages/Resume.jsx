import { useRef, useState, useEffect } from 'react'
import { Check, Download, RefreshCw, Upload, Sparkles, Mic } from 'lucide-react'
import usePond from '../hooks/usePond.js'
import { uploadAndTailorResume } from '../api.js'

function Mark({ on, children }) {
  return on ? <mark className="tl">{children}</mark> : <>{children}</>
}

export default function Resume() {
  const pond = useRef(null), pick = useRef(null)
  usePond(pond)

  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [over, setOver] = useState(false)
  const [role, setRole] = useState('')
  const [targetCompany, setTargetCompany] = useState('')
  const [extractedText, setExtractedText] = useState('')

  const [tailoredData, setTailoredData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [ap, setAp] = useState(new Set())
  const [saved, setSaved] = useState(false)

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const onSelectFile = (selected) => {
    if (!selected) return
    setFile(selected)
    setTailoredData(null)
    setExtractedText('')
    setAp(new Set())
    if (/pdf|image/.test(selected.type)) {
      setUrl(URL.createObjectURL(selected))
    } else {
      setUrl('')
    }
  }

  const drop = (e) => {
    e.preventDefault()
    setOver(false)
    onSelectFile(e.dataTransfer.files?.[0])
  }

  const startTailoring = async () => {
    if (!file) {
      alert('Please upload a resume file (PDF or TXT) first.')
      return
    }
    if (!role.trim()) {
      alert('Please enter your target role (e.g. Senior Backend Engineer).')
      return
    }

    setLoading(true)
    setAp(new Set())
    setSaved(false)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('aimed_role', role)
      formData.append('target_company', targetCompany)

      try {
        const savedHandles = localStorage.getItem('ark_handles')
        if (savedHandles) {
          const parsed = JSON.parse(savedHandles)
          if (parsed.github_username) formData.append('github_username', parsed.github_username)
          if (parsed.leetcode_username) formData.append('leetcode_username', parsed.leetcode_username)
        }
      } catch {
        // ignore
      }

      const res = await uploadAndTailorResume(formData)
      setTailoredData(res)
      if (res.extracted_text) {
        setExtractedText(res.extracted_text)
      }
    } catch (err) {
      console.error('Tailoring error:', err)
      alert(`Error tailoring resume: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const toggle = (id) => {
    setAp((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const applyAll = () => {
    if (!tailoredData) return
    const ids = (tailoredData.suggestions || []).map((s) => s.id)
    ids.push('summary', 'skills', 'bullet')
    setAp(new Set(ids))
  }

  const save = () => {
    if (!tailoredData) return
    const textToSave = tailoredData.full_tailored_text || extractedText
    const blob = new Blob([textToSave], { type: 'text/markdown;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `Tailored_Resume_${(role || 'Engineer').replace(/\s+/g, '_')}.md`
    a.click()
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }
  const findCoursesForGaps = () => {
    if (!tailoredData) return
    const gaps = [
      ...(tailoredData.skill_gaps || []),
      ...(tailoredData.added_skills || []),
    ].map((g) => String(g).trim()).filter(Boolean)
    let areas = [...new Set(gaps)].slice(0, 2)
    if (!areas.length) areas = [role.trim() || 'software engineering']
    try {
      localStorage.setItem('ark_courses_seed', JSON.stringify({ role: role.trim(), areas, source: 'resume', at: Date.now() }))
    } catch (e) {
      // storage blocked: the courses page will open with its default search
    }
    window.location.hash = '#courses'
  }
  const practiceInterview = () => {
    if (!tailoredData) return
    const seed = {
      role: role.trim(),
      company: targetCompany.trim(),
      resume: (extractedText || '').slice(0, 6000),
      skill_gaps: tailoredData.skill_gaps || [],
      at: Date.now(),
    }
    try {
      localStorage.setItem('ark_interview_seed', JSON.stringify(seed))
    } catch {
      // ignore
    }
    window.location.hash = '#interview'
  }

  const done = !!tailoredData
  const score = done ? Math.min(96, 62 + ap.size * 10) : 0
  const R = 40, C = 2 * Math.PI * R

  return (
    <section className="pond pg fixed-pg" ref={pond}>
      <div className="pg-in fixed">
        <header className="pg-head">
          <h1 className="px sm" style={{ color: '#111' }}>RESUME TAILOR</h1>
          <span className="mcp-badge">
            <i /> ARK Senior SWE Agent · PDF &amp; TXT
          </span>
        </header>

        <div className="rs-in">
          <section
            className={'ask a4' + (over ? ' over' : '') + (file ? ' has' : '')}
            onDragOver={(e) => { e.preventDefault(); setOver(true) }}
            onDragLeave={() => setOver(false)}
            onDrop={drop}
            onClick={() => !file && pick.current?.click()}
          >
            <input
              ref={pick}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              hidden
              onChange={(e) => onSelectFile(e.target.files?.[0])}
            />

            {!file ? (
              <div className="a4-empty">
                <div className="upload-ico">
                  <Upload size={26} />
                </div>
                <b style={{ fontSize: '18px', color: '#111' }}>Upload Your Resume</b>
                <span className="hint">Drag and drop your PDF or TXT file here, or click to browse</span>
                <button
                  className="pbtn dark"
                  onClick={(e) => { e.stopPropagation(); pick.current?.click() }}
                >
                  Choose File
                </button>
              </div>
            ) : (
              <div className="a4-wrap">
                <div className="a4-bar">
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                  <button
                    className="pbtn ghost"
                    onClick={() => pick.current?.click()}
                    style={{ fontSize: '11px', padding: '4px 10px', flex: 'none' }}
                  >
                    Change File
                  </button>
                </div>

                {file.type === 'application/pdf' && url && !done ? (
                  <object
                    className="a4-prev"
                    data={url + '#toolbar=0&navpanes=0'}
                    type="application/pdf"
                    aria-label={file.name}
                  />
                ) : (
                  <div className="sres">
                    {done ? (
                      <div>
                        <h4>Tailored Summary</h4>
                        <p>
                          <Mark on={ap.has('summary')}>
                            {ap.has('summary') ? tailoredData.summary_tailored : (tailoredData.summary_original || 'Uploaded summary')}
                          </Mark>
                        </p>

                        {tailoredData.bullet_improvements?.length > 0 && (
                          <>
                            <h4>Bullet Improvements</h4>
                            <ul>
                              {tailoredData.bullet_improvements.map((b, idx) => (
                                <li key={idx}>
                                  <Mark on={ap.has('bullet')}>
                                    {ap.has('bullet') ? b.after : b.before}
                                  </Mark>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}

                        {tailoredData.added_skills?.length > 0 && (
                          <>
                            <h4>Skills Added for Role</h4>
                            <p>
                              <Mark on={ap.has('skills')}>
                                {tailoredData.added_skills.join(', ')}
                              </Mark>
                            </p>
                          </>
                        )}

                        <h4 style={{ marginTop: '16px' }}>Full Generated Resume Draft</h4>
                        <pre className="doc-pre">
                          {tailoredData.full_tailored_text}
                        </pre>
                      </div>
                    ) : (
                      <div>
                        <h4>Resume Document</h4>
                        <p style={{ color: '#666', fontSize: '13px', lineHeight: '1.6' }}>
                          File ready: <b>{file.name}</b>. Enter your target role on the right and click <b>"Tailor Resume"</b> to start the AI analysis.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <div className="rs-side">
            <section className="ask rsc">
              <header className="between">
                <b>Target Role &amp; Company</b>
                <span className="chip soft">ARK Senior SWE Agent</span>
              </header>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  <small style={{ fontWeight: '600', color: '#555' }}>Aimed Role *</small>
                  <input
                    className="f-in side-in"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                  />
                </div>
                <div>
                  <small style={{ fontWeight: '600', color: '#555' }}>Target Company (Optional)</small>
                  <input
                    className="f-in side-in"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                    placeholder="e.g. Google, Stripe, Startups"
                  />
                </div>
              </div>

              <div className="arow">
                <button
                  className="pbtn dark"
                  onClick={startTailoring}
                  disabled={loading || !file || !role.trim()}
                  style={{ width: '100%', padding: '10px' }}
                >
                  {loading ? (
                    <>
                      <RefreshCw size={15} className="spin" /> Tailoring with Senior SWE Agent...
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} /> Tailor Resume
                    </>
                  )}
                </button>
              </div>
            </section>

            <section className="ask rsc">
              <header className="between">
                <b>Skill Alignment &amp; Match</b>
                {done && <span className="chip soft">{ap.size} edits applied</span>}
              </header>
              {!done ? (
                <small className="empty-s">Upload your resume and click Tailor to see keyword match, additions, and gaps.</small>
              ) : (
                <div className="match">
                  <div className="mring">
                    <svg viewBox="0 0 100 100" aria-hidden="true">
                      <circle cx="50" cy="50" r={R} className="tr" />
                      <circle
                        cx="50"
                        cy="50"
                        r={R}
                        className="fg"
                        style={{
                          strokeDasharray: C,
                          strokeDashoffset: C * (1 - score / 100),
                        }}
                      />
                    </svg>
                    <div>
                      <b>{score}</b>
                      <small>/ 100</small>
                    </div>
                  </div>
                  <div className="kws">
                    <small>Skills Found &amp; Added</small>
                    <div className="tags">
                      {(tailoredData.matched_skills || []).map((k) => (
                        <span key={k} className="ok">{k}</span>
                      ))}
                      {(tailoredData.added_skills || []).map((k) => (
                        <span key={k} className={ap.has('skills') ? 'ok' : 'gap'}>
                          +{k} {ap.has('skills') ? '✓' : ''}
                        </span>
                      ))}
                      {(tailoredData.skill_gaps || []).map((k) => (
                        <span key={k} className="gap">Gap: {k}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {done && (
                <div style={{ marginTop: '14px' }}>
                  <small style={{ fontWeight: '600', color: '#555' }}>
                    Role skill references · Roadmap.sh
                  </small>
                  {tailoredData.roadmap_sources?.length ? (
                    <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                      {tailoredData.roadmap_sources.map((source, index) => (
                        <li key={`${source.url}-${index}`} style={{ marginBottom: '6px' }}>
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            {source.title}
                          </a>
                          {source.snippet && (
                            <div style={{ color: '#666', fontSize: '11px', marginTop: '2px' }}>
                              {source.snippet}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="empty-s" style={{ marginTop: '4px' }}>
                      No role-specific Roadmap.sh reference was found; role skill gaps are not source-verified.
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="ask rsc">
              <header className="between">
                <b>Suggested Changes</b>
                {done && <button className="pbtn ghost" onClick={applyAll}>Apply all</button>}
              </header>
              {!done ? (
                <small className="empty-s">Specific suggestions tailored to your target role will appear here.</small>
              ) : (
                <div className="sugs">
                  <div className="sg" style={{ borderColor: ap.has('summary') ? '#3f7a1f' : '#deded8' }}>
                    <div className="t">
                      <b>Lead with Targeted Summary</b>
                      <small style={{ color: '#666', marginTop: '2px' }}>
                        Replaces generic overview with high-impact summary for {role}.
                      </small>
                    </div>
                    <button
                      className={`pbtn ${ap.has('summary') ? 'ghost' : 'dark'}`}
                      onClick={() => toggle('summary')}
                      style={{ fontSize: '12px', minWidth: '75px' }}
                    >
                      {ap.has('summary') ? <span className="applied"><Check size={13} /> Applied</span> : 'Apply'}
                    </button>
                  </div>

                  {tailoredData.added_skills?.length > 0 && (
                    <div className="sg" style={{ borderColor: ap.has('skills') ? '#3f7a1f' : '#deded8' }}>
                      <div className="t">
                        <b>Add Required Skills: {tailoredData.added_skills.join(', ')}</b>
                        <small style={{ color: '#666', marginTop: '2px' }}>
                          Required tools identified for {targetCompany || role}.
                        </small>
                      </div>
                      <button
                        className={`pbtn ${ap.has('skills') ? 'ghost' : 'dark'}`}
                        onClick={() => toggle('skills')}
                        style={{ fontSize: '12px', minWidth: '75px' }}
                      >
                        {ap.has('skills') ? <span className="applied"><Check size={13} /> Applied</span> : 'Apply'}
                      </button>
                    </div>
                  )}

                  {tailoredData.bullet_improvements?.length > 0 && (
                    <div className="sg" style={{ borderColor: ap.has('bullet') ? '#3f7a1f' : '#deded8' }}>
                      <div className="t">
                        <b>Quantify Experience Bullets</b>
                        <small style={{ color: '#666', marginTop: '2px' }}>
                          Adds metrics and performance impact to your bullets.
                        </small>
                      </div>
                      <button
                        className={`pbtn ${ap.has('bullet') ? 'ghost' : 'dark'}`}
                        onClick={() => toggle('bullet')}
                        style={{ fontSize: '12px', minWidth: '75px' }}
                      >
                        {ap.has('bullet') ? <span className="applied"><Check size={13} /> Applied</span> : 'Apply'}
                      </button>
                    </div>
                  )}

                  {tailoredData.suggestions?.map((s) => (
                    <div className="sg" key={s.id}>
                      <div className="t">
                        <b>{s.title}</b>
                        <small>{s.why}</small>
                      </div>
                      {s.course ? (
                        <a className="pbtn ghost" href="#courses" style={{ fontSize: '12px' }}>
                          Find course
                        </a>
                      ) : (
                        <button
                          className={`pbtn ${ap.has(s.id) ? 'ghost' : 'dark'}`}
                          onClick={() => toggle(s.id)}
                          style={{ fontSize: '12px', minWidth: '75px' }}
                        >
                          {ap.has(s.id) ? <span className="applied"><Check size={13} /> Applied</span> : 'Apply'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {done && (
                <div className="dl" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    className="pbtn dark"
                    onClick={practiceInterview}
                    style={{ flexBasis: '100%' }}
                  >
                    <Mic size={14} /> Practice interview for this resume
                  </button>
                  <button className="pbtn" onClick={findCoursesForGaps} style={{ flexBasis: '100%' }}>
                    Find courses for my skill gaps
                  </button>
                  <a href="#vault" className="pbtn ghost" style={{ flex: 1, textAlign: 'center' }}>
                    View in Vault
                  </a>
                  <button className="pbtn dark" onClick={save} style={{ flex: 1 }}>
                    <Download size={14} /> {saved ? 'Saved ✓' : 'Download (.md)'}
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  )
}
