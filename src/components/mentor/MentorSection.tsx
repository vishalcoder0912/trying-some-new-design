import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { mentors } from './mentorData'
import './mentorSection.css'

type Mentor = (typeof mentors)[number]
const timing = 'cubic-bezier(.22,.78,.22,1)'
const isCompact = () => window.matchMedia('(max-width: 620px)').matches

export default function MentorSection({ reduced = false }: { reduced?: boolean }) {
  const [active, setActive] = useState<Mentor | null>(null)
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const source = useRef<DOMRect | null>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const switchOnly = useRef(false)
  const returnRect = useRef<DOMRect | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const portraitRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<Lenis | null>(null)
  const animationRef = useRef<Animation[]>([])
  const scrollTimer = useRef<number>(0)
  const scrollCleanupTimer = useRef<number>(0)
  const lastSelection = useRef<Mentor | null>(null)
  const closeFrame = useRef(0)

  function stopMotion() {
    animationRef.current.forEach(animation => animation.cancel())
    animationRef.current = []
    window.clearTimeout(scrollTimer.current)
    window.clearTimeout(scrollCleanupTimer.current)
    scrollRef.current?.destroy()
    scrollRef.current = null
  }

  useEffect(() => () => {
    animationRef.current.forEach(animation => animation.cancel())
    window.clearTimeout(scrollTimer.current)
    window.clearTimeout(scrollCleanupTimer.current)
    cancelAnimationFrame(closeFrame.current)
    scrollRef.current?.destroy()
  }, [])

  const scrollIntoView = useCallback((element: HTMLElement, alignProfile = false) => {
    // Desktop stays exactly where the user clicked. Only align the same section on narrow screens.
    if (!isCompact()) return
    const rect = element.getBoundingClientRect()
    const header = document.querySelector('header')?.getBoundingClientRect().height ?? 78
    if (rect.top >= header + 10 && (alignProfile ? rect.top <= header + 64 : rect.bottom <= window.innerHeight - 12)) return
    const target = Math.max(0, window.scrollY + rect.top - header - 22)
    if (reduced) {
      window.scrollTo({ top: target, behavior: 'instant' })
      return
    }
    scrollRef.current?.destroy()
    const lenis = new Lenis({ autoRaf: true, smoothWheel: false, syncTouch: false })
    scrollRef.current = lenis
    lenis.scrollTo(target, {
      duration: .62,
      easing: t => 1 - Math.pow(1 - t, 4),
      onComplete: () => {
        if (scrollRef.current === lenis) {
          lenis.destroy()
          scrollRef.current = null
        }
      },
    })
    scrollCleanupTimer.current = window.setTimeout(() => {
      if (scrollRef.current === lenis) { lenis.destroy(); scrollRef.current = null }
    }, 1300)
  }, [reduced])

  useLayoutEffect(() => {
    if (!active) {
      const previous = returnRect.current
      const selected = lastSelection.current
      const thumb = selected ? cardRefs.current[selected.id]?.querySelector<HTMLElement>('.mentor-thumb') : null
      if (previous && thumb && !reduced && typeof thumb.animate === 'function') {
        const target = thumb.getBoundingClientRect()
        animationRef.current = [thumb.animate([
          { transformOrigin: 'top left', transform: `translate(${previous.left - target.left}px,${previous.top - target.top}px) scale(${previous.width / Math.max(1, target.width)},${previous.height / Math.max(1, target.height)})`, opacity: .7 },
          { transformOrigin: 'top left', transform: 'none', opacity: 1 },
        ], { duration: isCompact() ? 420 : 570, easing: timing })]
      }
      returnRect.current = null
      return () => stopMotion()
    }
    const portrait = portraitRef.current
    const info = infoRef.current
    const panel = panelRef.current
    if (!portrait || !info || !panel) return
    const previous = source.current
    const compact = isCompact()
    panel.querySelector<HTMLElement>('#mentor-profile-title')?.focus({ preventScroll: true })
    if (!reduced && previous && typeof portrait.animate === 'function') {
      const target = portrait.getBoundingClientRect()
      // FLIP: invert the final portrait back to the clicked card, then animate into place.
      const dx = previous.left - target.left
      const dy = previous.top - target.top
      // Small screens use a compact transform and staged content reveal; no oversized horizontal travel.
      const portraitDuration = compact ? 480 : 680
      const sx = previous.width / Math.max(1, target.width)
      const sy = previous.height / Math.max(1, target.height)
      animationRef.current = [
        portrait.animate(switchOnly.current ? [
          { opacity: .35, transform: compact ? 'translateX(8px) scale(.96)' : 'translateX(14px) scale(.98)' },
          { opacity: 1, transform: 'none' },
        ] : [
          { transformOrigin: 'top left', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, borderRadius: '14px', opacity: .82 },
          { transformOrigin: 'top left', transform: 'translate(0px,0px) scale(1,1)', borderRadius: '20px', opacity: 1 },
        ], { duration: portraitDuration, easing: timing, fill: 'none' }),
      ]
      if (compact) {
        const heading = panel.querySelector<HTMLElement>('.mentor-profile-heading')
        const details = panel.querySelector<HTMLElement>('.mentor-profile-details')
        if (heading) animationRef.current.push(heading.animate([
          { opacity: 0, transform: 'translateX(12px)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 340, delay: 90, easing: timing, fill: 'backwards' }))
        if (details) animationRef.current.push(details.animate([
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 350, delay: 140, easing: timing, fill: 'backwards' }))
      } else {
        animationRef.current.push(info.animate([{ opacity: 0, transform: 'translateX(44px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 520, delay: 230, easing: timing, fill: 'backwards' }))
      }
    }
    // Keep the same viewport position on desktop; Lenis only aligns the section on small screens.
    if (compact && !switchOnly.current) {
      // Start Lenis with the opening transition, rather than scrolling after it finishes.
      scrollTimer.current = window.setTimeout(() => {
        if (slotRef.current) scrollIntoView(slotRef.current, true)
      }, 0)
    }
    return () => stopMotion()
  }, [active, reduced, scrollIntoView])

  function select(mentor: Mentor) {
    if (mentor.id === active?.id) return
    cancelAnimationFrame(closeFrame.current)
    stopMotion()
    switchOnly.current = active !== null
    source.current = active ? portraitRef.current?.getBoundingClientRect() ?? null : cardRefs.current[mentor.id]?.querySelector('.mentor-thumb')?.getBoundingClientRect() ?? null
    lastSelection.current = mentor
    setActive(mentor)
  }
  function close() {
    stopMotion()
    const selected = lastSelection.current
    returnRect.current = portraitRef.current?.getBoundingClientRect() ?? null
    setActive(null)
    closeFrame.current = requestAnimationFrame(() => {
      const card = selected ? cardRefs.current[selected.id] : null
      if (card) {
        card.focus({ preventScroll: true })
        scrollIntoView(card)
      }
    })
  }

  return <section className="section mentor-section" id="mentors" onKeyDown={event => { if (event.key === 'Escape' && active) { event.preventDefault(); close() } }}>
    <div className="container mentor-stage-slot" ref={slotRef}>
      {!active ? <div className="mentor-layout">
        <div className="mentor-intro">
          <p className="eyebrow">04 / Guidance that matters</p>
          <h2>Learn from the <em>way work happens.</em></h2>
          <p>Our proposed mentorship model brings together three complementary perspectives. These are illustrative roles, not claims about actual staff.</p>
          <a className="button outline" href="/community">Explore the community ↗</a>
        </div>
        <div className="mentor-selection">
          <div className="mentor-select-label"><span>Choose a perspective</span><span>01 — 03</span></div>
          <div className="mentor-grid" aria-label="Practitioner profiles">
            {mentors.map((mentor, i) => <button
              type="button"
              ref={node => { cardRefs.current[mentor.id] = node }}
              key={mentor.id}
              className="mentor-card mentor-select-card"
              aria-expanded={false}
              onClick={() => select(mentor)}
              data-reveal
            >
              <div className={'avatar mentor-thumb avatar-' + i}>
                <img src={mentor.image} alt="" width="600" height="660" loading="lazy"/>
                <span className="mentor-initial">{mentor.initial}✳</span>
                <span className="mentor-thumb-arrow" aria-hidden="true">↗</span>
              </div>
              <h3>{mentor.title}</h3>
              <p>{mentor.focus}</p>
            </button>)}
          </div>
        </div>
      </div> : <section key={active.id} ref={panelRef} id="mentor-profile" className={`mentor-profile mentor-profile-${active.accent}`} aria-labelledby="mentor-profile-title">
        <div className="mentor-profile-portrait" ref={portraitRef}>
          <img src={active.image} alt={`Illustrated portrait of a ${active.title.toLowerCase()}`} width="600" height="660"/>
          <div className="mentor-profile-image-label"><span>Illustrated profile</span><span>0{mentors.indexOf(active) + 1} / 03</span></div>
        </div>
        <div className="mentor-profile-info" ref={infoRef}>
          <div className="mentor-profile-header">
            <div className="mentor-info-top"><span className="eyebrow"><span className="mentor-status-dot"/> 04 / Guidance that matters</span><button type="button" className="mentor-close" aria-label="Close practitioner profile" onClick={close}>×</button></div>
            <div className="mentor-profile-switch" aria-label="Switch practitioner">{mentors.map(mentor => <button key={mentor.id} type="button" aria-pressed={active.id === mentor.id} onClick={() => select(mentor)}>{mentor.title}</button>)}</div>
          </div>
          <div className="mentor-profile-heading">
            <p className="mentor-focus">{active.focus}</p>
            <h3 id="mentor-profile-title" tabIndex={-1}>{active.title}</h3>
          </div>
          <div className="mentor-profile-details">
          <p className="mentor-description">{active.description}</p>
          <div className="mentor-topics"><h4>What you can explore</h4><ul>{active.topics.map(topic => <li key={topic}><span aria-hidden="true">✳</span>{topic}</li>)}</ul></div>
          <div className="mentor-session"><span className="eyebrow">Example mentoring session</span><p>{active.session}</p></div>
          <a className="mentor-link" href="/community">Explore the mentorship community <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>}
    </div>
  </section>
}
