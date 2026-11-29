'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

import { uploadPhotoAction } from '@/app/(frontend)/actions'
import {
  DIFFICULTIES,
  LEVEL_LABELS,
  SURPRISE,
  difficultyLabel,
  guideFor,
  hobbyState,
  projectKey,
  projectMinutes,
  projectProgress,
  rankProjects,
  reassurance,
  recommendedDifficulty,
  skippableSteps,
  suggestionReason,
  type Project,
} from '@/lib/hobby-paths'
import { formatMinutes } from '@/lib/revive-progress'
import {
  petName,
  type GardenReward,
  type HobbyAssessment,
  type ProjectPhoto,
  type ProjectRecord,
  type ReviveData,
  type SessionEntry,
} from '@/lib/revive-types'

import { Companion } from './Companion'
import { PlantPortrait, plantLabel } from './Garden'
import { Icon } from './Icon'
import { AppHeader, Button, ProgressBar, hobbyIcon, hobbyImage } from './ui'

type SetData = Dispatch<SetStateAction<ReviveData>>

export type HobbyView = { hobby: string | null; screen: 'list' | 'assess' | 'path' | 'project'; projectId?: string }

const today = () => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/* -------------------------------------------------------------- progress */

function findProject(data: ReviveData, hobby: string, projectId?: string) {
  const projects = rankProjects(hobby, data.hobbyAssessments[hobby])
  return projects.find((project) => project.id === projectId) ?? hobbyState(hobby, data).project
}

function recordFor(data: ReviveData, hobby: string, projectId: string): ProjectRecord {
  return (
    data.projectRecords[projectKey(hobby, projectId)] ?? {
      hobby,
      projectId,
      done: [],
      skipped: [],
      completions: 0,
      startedAt: new Date().toISOString(),
      photos: [],
    }
  )
}

function withRecord(data: ReviveData, record: ProjectRecord): ReviveData {
  return {
    ...data,
    projectRecords: { ...data.projectRecords, [projectKey(record.hobby, record.projectId)]: record },
    activeProjects: { ...data.activeProjects, [record.hobby]: record.projectId },
  }
}

/** Marks the next step of a project as done, logs the session and grows a plant. */
export function completeStep(data: ReviveData, hobby: string, projectId: string, minutes: number) {
  const project = findProject(data, hobby, projectId)
  const record = recordFor(data, hobby, project.id)
  const stepIndex = Math.max(0, projectProgress(project, record).next)
  const step = project.steps[stepIndex]
  const done = [...new Set([...record.done, stepIndex])]
  const finished = project.steps.every((_, i) => done.includes(i) || record.skipped.includes(i))
  const totalFinished = Object.values(data.projectRecords).reduce((sum, r) => sum + r.completions, 0) + (finished ? 1 : 0)
  const id = `${hobby}-${project.id}-${stepIndex}-${Date.now()}`
  const type: GardenReward['type'] = finished ? (totalFinished % 3 === 0 ? 'special' : 'tree') : data.sessionLog.length % 3 === 2 ? 'bush' : 'flower'
  const now = new Date()
  const reward: GardenReward = {
    id,
    plantKey: `${hobby}-${project.id}`,
    type,
    label: plantLabel(type, id),
    source: finished ? `finished the whole project “${project.title}”` : `finished “${step.title}” in ${project.title}`,
    date: today(),
  }
  const entry: SessionEntry = { id, hobby, projectId: project.id, projectTitle: project.title, stepTitle: step.title, minutes, date: now.toISOString() }
  const nextRecord: ProjectRecord = {
    ...record,
    done,
    completions: record.completions + (finished ? 1 : 0),
    finishedAt: finished ? now.toISOString() : record.finishedAt,
  }
  const next = { ...withRecord(data, nextRecord), gardenRewards: [...data.gardenRewards, reward], sessionLog: [...data.sessionLog, entry] }
  return { next, reward, projectFinished: finished }
}

/* ------------------------------------------------------------ assessment */

function ChoiceGrid({ options, value, onToggle, single = false, details }: { options: string[]; value: string[]; onToggle: (option: string) => void; single?: boolean; details?: string[] }) {
  return (
    <div className={`assess-options ${details ? 'with-details' : ''}`}>
      {options.map((option, i) => {
        const selected = value.includes(option)
        return (
          <button type="button" key={option} className={selected ? 'selected' : ''} onClick={() => onToggle(option)} aria-pressed={selected}>
            <span>
              <strong>{option}</strong>
              {details?.[i] && <small>{details[i]}</small>}
            </span>
            <i className={single ? 'radio' : ''}>{selected && <Icon name="check" size={13} />}</i>
          </button>
        )
      })}
    </div>
  )
}

const emptyAssessment: HobbyAssessment = { level: 0, mediums: [], skills: [], explored: [], tryMediums: [] }

function AssessmentFlow({ hobby, data, onDone, onCancel }: { hobby: string; data: ReviveData; onDone: (assessment: HobbyAssessment) => void; onCancel: () => void }) {
  const guide = guideFor(hobby)
  const pet = petName(data)
  const [page, setPage] = useState(0)
  const [draft, setDraft] = useState<HobbyAssessment>(data.hobbyAssessments[hobby] ?? emptyAssessment)
  const toggle = (key: 'mediums' | 'skills' | 'explored') => (option: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(option) ? d[key].filter((x) => x !== option) : [...d[key], option] }))
  const toggleTry = (option: string) =>
    setDraft((d) => {
      if (option === SURPRISE) return { ...d, tryMediums: d.tryMediums.includes(SURPRISE) ? [] : [SURPRISE] }
      const list = d.tryMediums.filter((x) => x !== SURPRISE)
      return { ...d, tryMediums: list.includes(option) ? list.filter((x) => x !== option) : [...list, option] }
    })
  const pages = [
    { title: guide.levelQuestion, hint: 'Be honest and kind with yourself — this just sets your starting point.', valid: draft.level > 0, body: <ChoiceGrid single options={LEVEL_LABELS} details={guide.levelDetails} value={draft.level ? [LEVEL_LABELS[draft.level - 1]] : []} onToggle={(o) => setDraft((d) => ({ ...d, level: LEVEL_LABELS.indexOf(o) + 1 }))} /> },
    { title: guide.mediumQuestion, hint: 'Pick everything you’ve tried, even once. None is fine too.', valid: true, body: <ChoiceGrid options={guide.mediums} value={draft.mediums} onToggle={toggle('mediums')} /> },
    { title: guide.skillsQuestion, hint: 'Experienced? You’ll be able to skip warm-up steps you already know.', valid: true, body: <ChoiceGrid options={guide.skills} value={draft.skills} onToggle={toggle('skills')} /> },
    { title: guide.exploredQuestion, hint: 'We’ll lean your projects towards things you already love.', valid: true, body: <ChoiceGrid options={guide.explored} value={draft.explored} onToggle={toggle('explored')} /> },
    { title: guide.tryQuestion, hint: 'Pick as many as you like — or let us surprise you.', valid: draft.tryMediums.length > 0, body: <ChoiceGrid options={[...guide.mediums, SURPRISE]} value={draft.tryMediums} onToggle={toggleTry} /> },
  ]

  if (page === pages.length) {
    const suggestions = rankProjects(hobby, draft).slice(0, 3)
    return (
      <div className="tab-screen assess-results">
        <button className="back-link" onClick={() => setPage(pages.length - 1)}><Icon name="back" /> Change answers</button>
        <div className="results-hero">
          <Companion type={data.companion} size={92} color={data.companionColor} pattern={data.companionPattern} mood="happy" />
          <p className="eyebrow">YOUR STARTING POINT</p>
          <h1>Here’s where we’ll begin.</h1>
          <p>{pet} picked these {hobby.toLowerCase()} projects for you. You can open any project in the library, too.</p>
        </div>
        <div className="suggestion-list">
          {suggestions.map((project, i) => (
            <article key={project.id} className="suggestion-card">
              <span className="suggestion-rank">{i + 1}</span>
              <div>
                <small>{suggestionReason(project, draft)}</small>
                <h3>{project.title}</h3>
                <p>{project.summary}</p>
                <span><DifficultyBadge level={project.level} /> {project.steps.length} steps · {projectMinutes(project)} min</span>
              </div>
            </article>
          ))}
        </div>
        <Button onClick={() => onDone(draft)}>See all my projects</Button>
      </div>
    )
  }

  const current = pages[page]
  return (
    <div className="tab-screen assess-screen">
      <button className="back-link" onClick={page ? () => setPage(page - 1) : onCancel}><Icon name="back" /> {page ? 'Back' : 'My hobbies'}</button>
      <div className="assess-head">
        <span className="assess-icon"><Icon name={hobbyIcon(hobby)} size={26} /></span>
        <p className="eyebrow">{hobby} · Question {page + 1} of {pages.length}</p>
        <div className="assess-dots">{pages.map((_, i) => <i key={i} className={i < page ? 'done' : i === page ? 'current' : ''} />)}</div>
        <h1>{current.title}</h1>
        <p>{current.hint}</p>
      </div>
      {current.body}
      <div className="assess-footer"><Button onClick={() => setPage((p) => p + 1)} disabled={!current.valid}>{page === pages.length - 1 ? 'See my projects' : 'Continue'}</Button></div>
    </div>
  )
}

/* --------------------------------------------------------------- library */

export function DifficultyBadge({ level }: { level: number }) {
  const label = difficultyLabel(level)
  return <em className={`difficulty difficulty-${label.toLowerCase()}`}>{label}</em>
}

function ProjectCard({ hobby, project, data, onOpen, reason }: { hobby: string; project: Project; data: ReviveData; onOpen: () => void; reason?: string }) {
  const progress = projectProgress(project, data.projectRecords[projectKey(hobby, project.id)])
  const photo = progress.record?.photos.at(-1)
  const status = progress.finished
    ? `Finished${progress.completions > 1 ? ` ${progress.completions}×` : ''}`
    : progress.started
      ? `In progress · ${progress.handled} of ${project.steps.length} steps`
      : progress.completions
        ? `Practising again · finished ${progress.completions}×`
        : `${project.steps.length} steps · ${projectMinutes(project)} min`
  return (
    <button className={`library-card ${progress.finished ? 'is-finished' : progress.started ? 'is-started' : ''}`} onClick={onOpen}>
      <span className="library-thumb">
        {photo ? <img src={photo.url} alt={`Your ${project.title}`} /> : <Icon name={progress.finished ? 'check' : hobbyIcon(hobby)} size={22} />}
      </span>
      <div>
        <span className="library-meta"><DifficultyBadge level={project.level} /><small>{project.focus}</small></span>
        <h3>{project.title}</h3>
        <p>{status}</p>
        {reason && <span className="reason-chip">{reason}</span>}
        {progress.started && !progress.finished && <ProgressBar ratio={progress.handled / project.steps.length} label="Steps done" className="tiny" />}
      </div>
      <Icon name="chevron" size={18} />
    </button>
  )
}

function ProjectLibrary({ hobby, data, setData, setView }: { hobby: string; data: ReviveData; setData: SetData; setView: (v: HobbyView) => void }) {
  const state = hobbyState(hobby, data)
  const assessment = data.hobbyAssessments[hobby]
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [confirmRetake, setConfirmRetake] = useState(false)
  const [medium, setMedium] = useState('All')
  const target = recommendedDifficulty(assessment)
  const mediums = ['All', ...new Set(state.projects.map((project) => project.focus))]
  const visible = state.projects.filter((project) => medium === 'All' || project.focus === medium)
  const pick = state.projects.find((project) => !projectProgress(project, data.projectRecords[projectKey(hobby, project.id)]).finished)
  const photos = state.projects.flatMap((project) =>
    (data.projectRecords[projectKey(hobby, project.id)]?.photos ?? []).map((photo) => ({ photo, project })),
  )
  const open = (project: Project) => setView({ hobby, screen: 'project', projectId: project.id })

  return (
    <div className="tab-screen detail-screen path-screen">
      <button className="back-link" onClick={() => setView({ hobby: null, screen: 'list' })}><Icon name="back" /> My hobbies</button>
      <div className="detail-hero">
        <span><Icon name={hobbyIcon(hobby)} size={38} /></span>
        <p>Your project library</p>
        <h1>{hobby}</h1>
        <small>{state.finishedCount} of {state.total} projects finished · best fit for you: {DIFFICULTIES[target - 1]}</small>
        <ProgressBar ratio={state.finishedCount / state.total} label={`${hobby} projects finished`} className="path-bar" />
        <div className="hobby-actions">
          <button onClick={() => (confirmRetake ? setView({ hobby, screen: 'assess' }) : setConfirmRetake(true))}>{confirmRetake ? 'Tap again to retake' : 'Retake check'}</button>
          <button onClick={() => {
            if (!confirmRemove) return setConfirmRemove(true)
            setData((d) => ({ ...d, hobbies: d.hobbies.filter((h) => h !== hobby) }))
            setView({ hobby: null, screen: 'list' })
          }}>{confirmRemove ? 'Tap again to remove' : 'Remove hobby'}</button>
        </div>
        {confirmRetake && <p className="retake-note">Your garden, photos and finished projects stay. Only the recommendations change.</p>}
      </div>

      {pick && (
        <>
          <div className="section-heading"><div><span>RECOMMENDED NEXT</span><h2>Picked for you</h2></div></div>
          <ProjectCard hobby={hobby} project={pick} data={data} onOpen={() => open(pick)} reason={suggestionReason(pick, assessment)} />
        </>
      )}

      <div className="section-heading"><div><span>CHOOSE ANY PROJECT</span><h2>All {hobby.toLowerCase()} projects</h2></div></div>
      {mediums.length > 2 && (
        <div className="interest-chips">{mediums.map((m) => <button key={m} className={medium === m ? 'selected' : ''} onClick={() => setMedium(m)}>{m}</button>)}</div>
      )}
      {([1, 2, 3] as const).map((level) => {
        const group = visible.filter((project) => project.level === level)
        if (!group.length) return null
        return (
          <section key={level} className="library-group">
            <h3 className={`library-level difficulty-${DIFFICULTIES[level - 1].toLowerCase()}`}>
              <span>{DIFFICULTIES[level - 1]}</span>
              {level === target && <small>Your level</small>}
            </h3>
            {group.map((project) => <ProjectCard key={project.id} hobby={hobby} project={project} data={data} onOpen={() => open(project)} />)}
          </section>
        )
      })}

      {photos.length > 0 && (
        <>
          <div className="section-heading"><div><span>YOUR FINISHED WORK</span><h2>What you’ve made</h2></div></div>
          <div className="work-gallery">
            {photos.map(({ photo, project }) => (
              <button key={photo.url + photo.date} onClick={() => open(project)}>
                <img src={photo.url} alt={`Your ${project.title}`} />
                <span>{project.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {state.allFinished && <div className="path-complete"><Icon name="spark" /><p><strong>Every project finished — amazing.</strong><br />Open any of them to practise again, or retake the check.</p></div>}
    </div>
  )
}

/* ---------------------------------------------------------------- photos */

/** Shrinks a photo in the browser so uploads stay small and fast. */
async function shrinkImage(file: File, maxSize = 1000): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not read that image.'))
      el.src = url
    })
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function PhotoPicker({ label, alt, onUploaded, compact = false }: { label: string; alt: string; onUploaded: (photo: ProjectPhoto) => void; compact?: boolean }) {
  const [status, setStatus] = useState<'idle' | 'uploading' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const pick = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setStatus('error')
      setMessage('Please choose an image file.')
      return
    }
    setStatus('uploading')
    try {
      const dataUrl = await shrinkImage(file)
      const result = await uploadPhotoAction(dataUrl, alt)
      if (!result.ok || !result.url) throw new Error(result.message || 'Upload failed.')
      onUploaded({ url: result.url, mediaId: result.mediaId, date: new Date().toISOString() })
      setStatus('idle')
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Upload failed.')
    }
  }
  return (
    <label className={`photo-picker ${compact ? 'compact' : ''} ${status === 'uploading' ? 'busy' : ''}`}>
      <input type="file" accept="image/*" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} disabled={status === 'uploading'} />
      <Icon name="camera" size={compact ? 17 : 24} />
      <span>{status === 'uploading' ? 'Uploading your photo…' : label}</span>
      {status === 'error' && <small role="alert">{message}</small>}
    </label>
  )
}

/* --------------------------------------------------------------- project */

function ProjectScreen({ hobby, projectId, data, setData, setView, onStartTimer }: { hobby: string; projectId?: string; data: ReviveData; setData: SetData; setView: (v: HobbyView) => void; onStartTimer: (projectId: string) => void }) {
  const project = findProject(data, hobby, projectId)
  const assessment = data.hobbyAssessments[hobby]
  const record = data.projectRecords[projectKey(hobby, project.id)]
  const progress = projectProgress(project, record)
  const canSkip = skippableSteps(project, assessment)
  const pet = petName(data)
  const photos = record?.photos ?? []
  const [viewing, setViewing] = useState<ProjectPhoto | null>(null)

  const update = (change: (r: ProjectRecord) => ProjectRecord) =>
    setData((d) => withRecord(d, change(recordFor(d, hobby, project.id))))
  const skip = (i: number) => update((r) => ({ ...r, skipped: [...new Set([...r.skipped, i])] }))
  const unskip = (i: number) => update((r) => ({ ...r, skipped: r.skipped.filter((x) => x !== i) }))
  const addPhoto = (photo: ProjectPhoto) => update((r) => ({ ...r, photos: [...r.photos, photo] }))
  const practiseAgain = () => update((r) => ({ ...r, done: [], skipped: [], startedAt: new Date().toISOString() }))

  return (
    <div className="tab-screen project-screen">
      <button className="back-link" onClick={() => setView({ hobby, screen: 'path' })}><Icon name="back" /> {hobby} projects</button>
      <div className="project-banner">
        {photos.length ? <img src={photos.at(-1)!.url} alt={`Your ${project.title}`} /> : <Image src={hobbyImage(hobby)} alt="" width={420} height={180} />}
        <span><DifficultyBadge level={project.level} /> {project.focus} · {projectMinutes(project)} min</span>
      </div>
      <p className="eyebrow">{progress.finished ? 'FINISHED PROJECT' : progress.started ? 'IN PROGRESS' : 'PROJECT'}</p>
      <h1 className="project-title">{project.title}</h1>
      <p className="project-summary">{project.summary}</p>
      <div className="project-meter">
        <span>{progress.handled} of {project.steps.length} little steps{record?.skipped.length ? ` · ${record.skipped.length} skipped` : ''}</span>
        <ProgressBar ratio={progress.handled / project.steps.length} label="Project progress" />
      </div>

      {progress.finished && (
        <section className="finished-card">
          <div className="finished-head">
            <Companion type={data.companion} size={58} color={data.companionColor} pattern={data.companionPattern} mood="happy" />
            <div>
              <strong>You finished this{progress.completions > 1 ? ` ${progress.completions} times` : ''}!</strong>
              <p>{photos.length ? `${pet} loves seeing what you made.` : `Add a photo of what you made — ${pet} would love to see it.`}</p>
            </div>
          </div>
          {photos.length > 0 && (
            <div className="photo-strip">
              {photos.map((photo) => (
                <button key={photo.url + photo.date} onClick={() => setViewing(photo)}>
                  <img src={photo.url} alt={`Your ${project.title}`} />
                  <small>{new Date(photo.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small>
                </button>
              ))}
            </div>
          )}
          <PhotoPicker label={photos.length ? 'Add another photo' : 'Add a photo of your finished piece'} alt={`${project.title} by ${data.name || 'a Revive member'}`} onUploaded={addPhoto} />
          <button className="again-button" onClick={practiseAgain}><Icon name="refresh" size={16} /> Practise this project again</button>
        </section>
      )}

      {!progress.finished && canSkip > 0 && (
        <p className="skip-note"><Icon name="skip" size={14} /> You already know the basics, so you can skip the first {canSkip === 1 ? 'step' : `${canSkip} steps`} if you like.</p>
      )}

      <div className="step-list">
        {project.steps.map((step, i) => {
          const stepDone = record?.done.includes(i)
          const skipped = record?.skipped.includes(i)
          const current = !progress.finished && i === progress.next
          return (
            <article key={step.title} className={`step-card ${stepDone ? 'done' : skipped ? 'skipped' : current ? 'current' : ''}`}>
              <span className="step-node">{stepDone ? <Icon name="check" size={14} /> : skipped ? <Icon name="skip" size={12} /> : i + 1}</span>
              <div>
                <small>{stepDone ? 'DONE' : skipped ? 'SKIPPED' : current ? 'NEXT STEP' : `STEP ${i + 1}`} · {step.minutes} MIN</small>
                <h3>{step.title}</h3>
                <p>You’ll practise {step.skill}.</p>
                {current && (
                  <>
                    <div className="reassure-card">
                      <Companion type={data.companion} size={46} color={data.companionColor} pattern={data.companionPattern} />
                      <p>{reassurance(step, i)}</p>
                    </div>
                    <p className="step-tip"><Icon name="spark" size={14} /><span><strong>{pet}’s tip:</strong> {step.tip}</span></p>
                    <button className="start-timer" onClick={() => onStartTimer(project.id)}><Icon name="play" size={15} /> Start {step.minutes}-minute timer</button>
                  </>
                )}
                {!stepDone && !skipped && !progress.finished && i < canSkip && (
                  <button className="skip-button" onClick={() => skip(i)}><Icon name="skip" size={13} /> Skip — I know this</button>
                )}
                {skipped && !progress.finished && <button className="skip-button" onClick={() => unskip(i)}>Do it anyway</button>}
              </div>
            </article>
          )
        })}
      </div>
      {viewing && (
        <div className="modal-backdrop" onClick={() => setViewing(null)}>
          <div className="photo-viewer" onClick={(e) => e.stopPropagation()}>
            <button className="sheet-close" onClick={() => setViewing(null)} aria-label="Close"><Icon name="close" /></button>
            <img src={viewing.url} alt={`Your ${project.title}`} />
            <p><strong>{project.title}</strong><br />{new Date(viewing.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------------------- timer */

export function TimerScreen({ data, hobby, projectId, onClose, onComplete }: { data: ReviveData; hobby: string; projectId: string; onClose: () => void; onComplete: (minutes: number) => void }) {
  const project = findProject(data, hobby, projectId)
  const progress = projectProgress(project, data.projectRecords[projectKey(hobby, project.id)])
  const stepIndex = Math.max(0, progress.next)
  const step = project.steps[stepIndex]
  const pet = petName(data)
  const [totalMs, setTotalMs] = useState(step.minutes * 60_000)
  const [runningSince, setRunningSince] = useState<number | null>(() => Date.now())
  const [banked, setBanked] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [confirmLeave, setConfirmLeave] = useState(false)
  const finishedRef = useRef(false)

  const elapsed = banked + (runningSince ? now - runningSince : 0)
  const remaining = Math.max(0, totalMs - elapsed)
  const timeUp = remaining === 0
  const running = runningSince !== null && !timeUp

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (timeUp && runningSince !== null) {
      setBanked(totalMs)
      setRunningSince(null)
    }
  }, [timeUp, runningSince, totalMs])

  const toggle = () => {
    if (runningSince) {
      setBanked(elapsed)
      setRunningSince(null)
    } else {
      setNow(Date.now())
      setRunningSince(Date.now())
    }
  }
  const finish = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    onComplete(Math.max(1, Math.round(elapsed / 60_000)))
  }

  const mins = Math.floor(remaining / 60_000)
  const secs = Math.floor((remaining % 60_000) / 1000)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const mood = timeUp ? 'happy' : running ? 'run' : 'idle'

  return (
    <div className="screen timer-screen">
      <header className="timer-top">
        <button className="icon-button" onClick={() => (confirmLeave || elapsed < 5000 ? onClose() : setConfirmLeave(true))} aria-label="Leave timer"><Icon name="back" /></button>
        <div><small>STEP {stepIndex + 1} OF {project.steps.length}</small><strong>{project.title}</strong></div>
        <span className="topbar-spacer" />
      </header>
      {confirmLeave && (
        <div className="leave-note">
          <p>Leave without saving this session? That’s okay too.</p>
          <div><button onClick={onClose}>Leave</button><button onClick={() => setConfirmLeave(false)}>Keep going</button></div>
        </div>
      )}
      <div className={`timer-garden ${running ? 'is-running' : ''} ${timeUp ? 'is-done' : ''}`}>
        <svg className="timer-hills" viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 70 Q90 30 190 62 Q280 30 400 58 L400 160 L0 160 Z" fill="#c3e3a4" />
          <path d="M0 98 Q100 76 200 94 Q300 74 400 92 L400 160 L0 160 Z" fill="#9fd07f" />
          {[30, 70, 330, 370, 120, 280].map((x, i) => (
            <g key={x} className="timer-flower" style={{ animationDelay: `${i * 0.3}s` }}>
              <line x1={x} y1={140} x2={x} y2={122} stroke="#4f9a55" strokeWidth="2.4" />
              <circle cx={x} cy={119} r="5.5" fill={['#ff8fab', '#ffd23f', '#b99cf0', '#7fb8ff', '#ff7a6b', '#f7a1d8'][i]} stroke="#3d3030" strokeWidth="1" />
              <circle cx={x} cy={119} r="2" fill="#ffe9a8" />
            </g>
          ))}
        </svg>
        <span className="timer-sun" />
        <div className="timer-runner">
          <span className="timer-runner-flip">
            <Companion type={data.companion} size={84} color={data.companionColor} pattern={data.companionPattern} mood={mood} />
          </span>
        </div>
        {timeUp && <span className="timer-bubble">We did it!</span>}
        {!running && !timeUp && <span className="timer-bubble">Resting… tap play</span>}
      </div>
      <main className="timer-body">
        <div className="timer-ring">
          <svg viewBox="0 0 128 128">
            <circle cx="64" cy="64" r={radius} fill="none" stroke="#efe9d8" strokeWidth="9" />
            <circle cx="64" cy="64" r={radius} fill="none" stroke={timeUp ? '#6dbb63' : 'var(--blue)'} strokeWidth="9" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - remaining / totalMs)} transform="rotate(-90 64 64)" />
          </svg>
          <div>
            <strong>{timeUp ? 'Done!' : `${mins}:${String(secs).padStart(2, '0')}`}</strong>
            <span>{timeUp ? formatMinutes(Math.round(elapsed / 60_000)) + ' of you-time' : running ? 'left' : 'paused'}</span>
          </div>
        </div>
        <h1>{step.title}</h1>
        <p className="timer-reassure">{timeUp ? `Look at you — that’s ${step.skill}, practised. ${pet} is so proud.` : reassurance(step, stepIndex)}</p>
        <p className="step-tip"><Icon name="spark" size={14} /><span><strong>{pet}’s tip:</strong> {step.tip}</span></p>
      </main>
      <footer className="timer-controls">
        {timeUp ? (
          <Button onClick={finish}>Plant my reward</Button>
        ) : (
          <>
            <button className="timer-round" onClick={toggle} aria-label={running ? 'Pause timer' : 'Resume timer'}><Icon name={running ? 'pause' : 'play'} size={22} /></button>
            <button className="timer-pill" onClick={() => setTotalMs((t) => t + 5 * 60_000)}>+5 min</button>
            <button className="timer-done" onClick={finish}><Icon name="check" size={17} /> I’m done</button>
          </>
        )}
      </footer>
    </div>
  )
}

/* ---------------------------------------------------------------- reward */

export function RewardPop({ reward, projectFinished, data, onClose, onGarden }: { reward: GardenReward; projectFinished: boolean; data: ReviveData; onClose: () => void; onGarden: () => void }) {
  const pet = petName(data)
  return (
    <div className="reward-overlay">
      <div className="reward-pop reward-pop2">
        <button className="reward-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <PlantPortrait reward={reward} />
        <p className="eyebrow">{projectFinished ? 'PROJECT COMPLETE!' : 'LOOK! SOMETHING GREW'}</p>
        <h2>{reward.label}</h2>
        <p>You {reward.source}, so a new {reward.label.toLowerCase()} is growing in {pet}’s garden.{projectFinished ? ' Add a photo of what you made so you can look back on it.' : ''}</p>
        <div>
          <button onClick={onClose}>{projectFinished ? 'Add a photo' : 'Keep going'}</button>
          <button onClick={onGarden}>Visit garden</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- hobby tab */

export function HobbiesTab({ data, setData, view, setView, onStartTimer }: { data: ReviveData; setData: SetData; view: HobbyView; setView: (v: HobbyView) => void; onStartTimer: (hobby: string, projectId: string) => void }) {
  const [adding, setAdding] = useState(false)
  const [newHobby, setNewHobby] = useState('')
  const hobby = view.hobby

  if (hobby && (view.screen === 'assess' || !data.hobbyAssessments[hobby])) {
    return (
      <AssessmentFlow
        key={hobby}
        hobby={hobby}
        data={data}
        onCancel={() => setView({ hobby: data.hobbyAssessments[hobby] ? hobby : null, screen: data.hobbyAssessments[hobby] ? 'path' : 'list' })}
        onDone={(assessment) => {
          setData((d) => ({
            ...d,
            hobbyAssessments: { ...d.hobbyAssessments, [hobby]: assessment },
            hobbyLevels: { ...d.hobbyLevels, [hobby]: assessment.level },
          }))
          setView({ hobby, screen: 'path' })
        }}
      />
    )
  }
  if (hobby && view.screen === 'project') {
    return <ProjectScreen hobby={hobby} projectId={view.projectId} data={data} setData={setData} setView={setView} onStartTimer={(projectId) => onStartTimer(hobby, projectId)} />
  }
  if (hobby && view.screen === 'path') return <ProjectLibrary hobby={hobby} data={data} setData={setData} setView={setView} />

  return (
    <div className="tab-screen hobbies-tab">
      <AppHeader title="My hobbies" subtitle="Choose a hobby to see every project in it." action={<button className="round-add" onClick={() => setAdding(true)} aria-label="Add a hobby"><Icon name="plus" /></button>} />
      <div className="mini-summary"><span><Icon name="sprout" /></span><p><strong>{data.hobbies.length} {data.hobbies.length === 1 ? 'hobby' : 'hobbies'}</strong><small>Each one has Easy, Medium and Hard projects</small></p></div>
      {!data.hobbies.length && <div className="empty-state"><Icon name="spark" /><p>No hobbies yet. Add one to get your first project.</p></div>}
      <div className="hobby-list">
        {data.hobbies.map((h) => {
          const state = hobbyState(h, data)
          return (
            <button key={h} onClick={() => setView({ hobby: h, screen: state.assessed ? 'path' : 'assess' })}>
              <Image className="hobby-cover" src={hobbyImage(h)} alt="" width={70} height={70} />
              <div>
                <h3>{h}</h3>
                <p>{state.assessed ? `${state.finishedCount} of ${state.total} projects finished` : 'Start with a quick starting-point check'}</p>
                <small>{state.assessed ? (state.allFinished ? 'Every project finished!' : `${state.progress.started ? 'Continue' : 'Next'}: ${state.project.title}`) : '5 short questions about your experience'}</small>
                <ProgressBar ratio={state.assessed ? state.finishedCount / state.total : 0} label={`${h} progress`} className="tiny" />
              </div>
              <Icon name="chevron" />
            </button>
          )
        })}
      </div>
      <button className="add-hobby-card" onClick={() => setAdding(true)}><span><Icon name="plus" /></span><div><strong>Add another hobby</strong><small>Something new, or an old favourite</small></div></button>
      {adding && (
        <div className="modal-backdrop" onClick={() => setAdding(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <button className="sheet-close" onClick={() => setAdding(false)} aria-label="Close"><Icon name="close" /></button>
            <p className="eyebrow">A new possibility</p>
            <h2>What would you like to explore?</h2>
            <label className="field-label">Hobby name<input autoFocus value={newHobby} onChange={(e) => setNewHobby(e.target.value)} placeholder="e.g. Pottery" /></label>
            <Button disabled={!newHobby.trim() || data.hobbies.includes(newHobby.trim())} onClick={() => {
              const name = newHobby.trim()
              setData((d) => ({ ...d, hobbies: [...d.hobbies, name] }))
              setAdding(false)
              setNewHobby('')
            }}>Add to my hobbies</Button>
          </div>
        </div>
      )}
    </div>
  )
}
