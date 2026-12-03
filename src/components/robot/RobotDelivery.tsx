import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { robotLetter } from '../../data/robotLetter'
import { clamp01, deliveryFrame } from '../../utils/deliveryMotion'
import './robotDelivery.css'

const RobotScene = lazy(() => import('./RobotScene'))

function RobotFallback() {
  return <svg className="robot-fallback" viewBox="0 0 320 350" fill="none" aria-hidden="true">
    <ellipse cx="160" cy="324" rx="100" ry="14" fill="#000" opacity=".25"/>
    <rect x="114" y="259" width="34" height="56" rx="16" fill="#8ac8aa"/><rect x="172" y="259" width="34" height="56" rx="16" fill="#8ac8aa"/>
    <rect x="106" y="294" width="49" height="25" rx="12" fill="#F9EDDA"/><rect x="165" y="294" width="49" height="25" rx="12" fill="#F9EDDA"/>
    <rect x="100" y="177" width="120" height="99" rx="31" fill="#F9EDDA"/><rect x="122" y="201" width="76" height="36" rx="13" fill="#8ac8aa"/>
    <rect x="150" y="178" width="20" height="13" rx="7" fill="#e1b471"/>
    <rect x="140" y="165" width="40" height="21" rx="9" fill="#8ac8aa"/>
    <rect x="149" y="26" width="22" height="27" rx="11" fill="#8ac8aa"/><circle cx="160" cy="23" r="14" fill="#e3b16c"/>
    <rect x="60" y="92" width="43" height="64" rx="21" fill="#8ac8aa"/><rect x="217" y="92" width="43" height="64" rx="21" fill="#8ac8aa"/>
    <rect x="78" y="50" width="164" height="132" rx="40" fill="#F9EDDA"/><rect x="92" y="68" width="136" height="93" rx="30" fill="#152E36"/>
    <rect x="122" y="91" width="22" height="31" rx="11" fill="#AFFFEC"/><rect x="176" y="91" width="22" height="31" rx="11" fill="#AFFFEC"/>
    <ellipse cx="111" cy="130" rx="10" ry="5" fill="#FFB4B7"/><ellipse cx="209" cy="130" rx="10" ry="5" fill="#FFB4B7"/>
    <path d="M150 131 Q160 142 170 131" stroke="#AFFFEC" strokeWidth="4" strokeLinecap="round"/>
    <path d="M105 198Q77 240 123 235M215 198Q243 240 197 235" stroke="#8ac8aa" strokeWidth="24" strokeLinecap="round"/>
    <rect x="108" y="208" width="104" height="75" rx="9" fill="#FFE8AC" stroke="#D69F64" strokeWidth="2"/>
    <path d="M121 224H198M121 233H181M121 242H162" stroke="#C49D69" strokeWidth="2" strokeLinecap="round"/>
    <path d="M160 269C143 258 153 247 160 254C167 247 177 258 160 269" fill="#D98564"/>
    <circle cx="108" cy="240" r="13" fill="#F9EDDA"/><circle cx="212" cy="240" r="13" fill="#F9EDDA"/>
  </svg>
}

const captions = {
  approach: 'Pip has something for you.',
  offer: 'A tiny delivery, made with care.',
  deliver: 'Here you go…',
  read: 'A message just for you.',
} as const

export default function RobotDelivery({ paused = false, reduced: reducedOverride }: { paused?: boolean; reduced?: boolean } = {}) {
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const reduced = reducedOverride ?? systemReduced
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSystemReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const section = useRef<HTMLElement>(null)
  const stageEl = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const pauseRef = useRef(paused || reduced)
  const [loadScene, setLoadScene] = useState(false)
  const [webglReady, setWebglReady] = useState(false)
  const [stage, setStage] = useState<keyof typeof captions>(reduced ? 'read' : 'approach')
  const [readable, setReadable] = useState(reduced)
  useEffect(() => { pauseRef.current = paused || reduced }, [paused, reduced])

  useEffect(() => {
    const node = section.current
    if (!node) return
    if (!('IntersectionObserver' in window)) { const id = requestAnimationFrame(() => setLoadScene(true)); return () => cancelAnimationFrame(id) }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setLoadScene(true)
        observer.disconnect()
      }
    }, { rootMargin: '700px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const root = section.current
    const sticky = stageEl.current
    if (!root || !sticky) return
    let scheduled = 0
    function sync() {
      scheduled = 0
      if (!root || !sticky) return
      const header = parseFloat(getComputedStyle(sticky).top) || 0
      const travel = Math.max(1, root.offsetHeight - sticky.offsetHeight)
      const next = reduced ? 1 : clamp01((header - root.getBoundingClientRect().top) / travel)
      progress.current = reduced ? 0.42 : next
      const state = deliveryFrame(next)
      sticky.style.setProperty('--delivery-progress', String(next))
      sticky.style.setProperty('--scene-opacity', String(reduced ? 1 : state.sceneOpacity))
      sticky.style.setProperty('--note-opacity', String(state.noteOpacity))
      sticky.style.setProperty('--note-scale', String(state.noteScale))
      sticky.style.setProperty('--fallback-shift', `${(1 - state.arrive) * 45}px`)
      sticky.style.setProperty('--fallback-scale', String(1 + state.offer * 0.06 + state.handoff * 0.15))
      setReadable(state.readable)
      setStage(state.stage)
    }
    function schedule() { if (!scheduled) scheduled = requestAnimationFrame(sync) }
    sync()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const observer = new ResizeObserver(schedule)
    observer.observe(root)
    observer.observe(sticky)
    return () => { window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); observer.disconnect(); cancelAnimationFrame(scheduled) }
  }, [reduced])

  const goTo = (next: number) => {
    const root = section.current
    const sticky = stageEl.current
    if (!root || !sticky) return
    const top = parseFloat(getComputedStyle(sticky).top) || 0
    window.scrollTo({ top: window.scrollY + root.getBoundingClientRect().top - top + Math.max(1, root.offsetHeight - sticky.offsetHeight) * next, behavior: 'smooth' })
  }

  return <section id="robot-delivery" ref={section} className={`robot-delivery ${reduced ? 'robot-delivery-reduced' : ''}`} aria-label="A special message from Pip">
    <div ref={stageEl} className="robot-stage" data-delivery-stage={stage} data-webgl={webglReady ? 'ready' : 'fallback'}>
      <div className="robot-stage-glow" aria-hidden="true"/>
      <div className="robot-stage-header"><span className="robot-stage-badge"><span/> A special delivery</span><span className="robot-stage-index">PIP / 001</span></div>
      <div className="robot-scenery" aria-hidden="true"><span className="robot-spark spark-one">✧</span><span className="robot-spark spark-two">✦</span><span className="robot-spark spark-three">✧</span><span className="robot-spark spark-four">·</span></div>
      <div className="robot-scene-wrap">
        {!webglReady && <RobotFallback/>}
        {loadScene && <Suspense fallback={null}><RobotScene progress={progress} paused={pauseRef} onReady={setWebglReady}/></Suspense>}
      </div>
      <div className="robot-note-wrap" inert={!readable} aria-hidden={!readable}>
        <article className="robot-note" id="pip-letter" aria-labelledby="pip-letter-title">
          <span className="robot-note-stamp" aria-hidden="true">♡</span>
          <p className="robot-note-kicker">Delivered by Pip · Made for you</p>
          <h2 id="pip-letter-title">{robotLetter.title}</h2>
          <div className="robot-note-text"><p className="robot-greeting">{robotLetter.greeting}</p>{robotLetter.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}<p>{robotLetter.signOff}<br/><strong>{robotLetter.signature}</strong></p></div>
          <span className="robot-note-mark" aria-hidden="true">✧</span>
        </article>
      </div>
      <div className="robot-stage-footer">
        <div className="robot-stage-copy"><span className="robot-stage-caption">{captions[stage]}</span><span className="robot-stage-instruction">{reduced ? 'Your note is ready.' : readable ? 'Keep scrolling to continue.' : 'Scroll to follow the delivery.'}</span></div>
        {!reduced && <button type="button" className="robot-action" onClick={() => goTo(readable ? 0 : 0.86)} aria-controls="pip-letter">{readable ? 'Replay delivery ↺' : 'Receive the note ↓'}</button>}
      </div>
      {!reduced && <div className="robot-progress" aria-hidden="true"><span/></div>}
    </div>
  </section>
}
