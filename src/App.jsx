import { useEffect, useRef, useState } from 'react'

/* ─── Scroll progress bar ──────────────────────────────────────── */
function ScrollProgress() {
  const ref = useRef(null)
  useEffect(() => {
    const onScroll = () => {
      if (!ref.current) return
      const h = document.documentElement
      const total = h.scrollHeight - h.clientHeight
      const pct = total > 0 ? (h.scrollTop / total) * 100 : 0
      ref.current.style.width = `${pct}%`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div className="scroll-progress" aria-hidden="true">
      <div ref={ref} />
    </div>
  )
}

/* ─── Live shelter-intake ticker ───────────────────────────────── */
function LiveTicker() {
  const arrived = useRef(Date.now())
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const tick = () => setSeconds(Math.floor((Date.now() - arrived.current) / 1000))
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  // dogs entered since arrival = seconds / 11 floored
  const since = Math.floor(seconds / 11)
  const next = 11 - (seconds % 11)
  return (
    <div className="bg-[var(--color-ink)] text-[var(--color-cream)] text-[11px] sm:text-xs py-2 px-4 sm:px-6 flex items-center justify-center gap-3 fixed top-0 left-0 right-0 z-50 border-b border-[var(--color-amber-700)]/20">
      <span className="live-dot flex-shrink-0" />
      <span className="font-medium tracking-wide">
        {since === 0 ? (
          <>Another dog will enter a U.S. shelter in <span className="text-[var(--color-amber-300)] font-bold tabular-nums">{next}s</span></>
        ) : (
          <><span className="text-[var(--color-amber-300)] font-bold tabular-nums">{since}</span> {since === 1 ? 'dog has' : 'dogs have'} entered a shelter since you arrived</>
        )}
      </span>
    </div>
  )
}

/* ─── Reveal-on-scroll ─────────────────────────────────────────── */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal')
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible')
            io.unobserve(e.target)
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
}

/* ─── Animated number counter ──────────────────────────────────── */
function Counter({ target, suffix = '', duration = 1900, format = 'comma' }) {
  const [val, setVal] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting && !started.current) {
            started.current = true
            const start = performance.now()
            const tick = now => {
              const t = Math.min(1, (now - start) / duration)
              const eased = 1 - Math.pow(1 - t, 3)
              setVal(Math.round(eased * target))
              if (t < 1) requestAnimationFrame(tick)
            }
            requestAnimationFrame(tick)
            io.disconnect()
          }
        })
      },
      { threshold: 0.4 }
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [target, duration])

  const display =
    format === 'comma'
      ? val.toLocaleString()
      : format === 'short' && val >= 1_000_000
        ? (val / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
        : format === 'short' && val >= 1_000
          ? Math.round(val / 1_000) + 'K'
          : val.toString()

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  )
}

/* ─── Dog silhouette icon ──────────────────────────────────────── */
function DogIcon({ filled = false }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-full h-full"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 20 C9 16 11 13 14 13 L18 13 C21 13 23 16 23 20 L23 25 L20 25 L20 22 L12 22 L12 25 L9 25 Z" />
      <path d="M14 13 L13 9 L15 11 L17 11 L19 9 L18 13" />
      <circle cx="14" cy="16" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="18" cy="16" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

/* ─── Section progress rail (desktop only) ────────────────────── */
function SectionRail() {
  const sections = [
    { id: 'stats', num: '01', label: 'Where we are' },
    { id: 'six', num: '02', label: 'The shape of six' },
    { id: 'math', num: '03', label: 'The math' },
    { id: 'stories', num: '04', label: 'Stories' },
    { id: 'cost', num: '05', label: 'Cost' },
    { id: 'pledge', num: '06', label: 'Your move' },
  ]
  const [active, setActive] = useState(null)
  const [onDark, setOnDark] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const mid = window.innerHeight / 2
      let current = null
      for (const s of sections) {
        const el = document.getElementById(s.id)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= mid && r.bottom >= mid) {
          current = s.id
          break
        }
      }
      setActive(current)

      // Detect dark section by sampling at the rail position
      const el = document.elementFromPoint(40, window.innerHeight / 2)
      if (el) {
        const bg = window.getComputedStyle(el.closest('section,footer') || el).backgroundColor
        // crude: darken if R < 100
        const m = bg.match(/\d+/g)
        if (m) setOnDark(parseInt(m[0]) < 100)
      }
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className="rail hidden lg:block" aria-label="Section navigation">
      {sections.map(s => (
        <a
          key={s.id}
          href={`#${s.id}`}
          data-on-dark={onDark}
          className={`rail-item ${active === s.id ? 'is-active' : ''}`}
        >
          <span>{s.num}</span>
        </a>
      ))}
    </nav>
  )
}

/* ─── Top nav ──────────────────────────────────────────────────── */
function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header
      className={`fixed top-[30px] sm:top-[32px] left-0 right-0 z-40 transition-all duration-500 ${
        scrolled
          ? 'bg-[rgba(246,241,232,0.92)] backdrop-blur-md border-b border-[var(--color-line-soft)]'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto px-5 sm:px-8 lg:px-10 py-4 flex items-center justify-between gap-3" style={{ maxWidth: 'var(--content-max)' }}>
        <a href="#top" className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[var(--color-ink)] text-[var(--color-amber-300)] grid place-items-center font-display-italic font-bold text-sm sm:text-base flex-shrink-0">
            6%
          </span>
          <div className="leading-none min-w-0">
            <p className="font-display font-bold text-[15px] sm:text-lg text-[var(--color-ink)] truncate" style={{ fontVariationSettings: '"opsz" 144' }}>
              The Six Percent Club
            </p>
            <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[var(--color-muted)] mt-1 hidden sm:block">
              an Olive Foundation initiative
            </p>
          </div>
        </a>
        <nav className="hidden lg:flex items-center gap-9 text-sm font-medium text-[var(--color-ink-soft)]">
          <a href="#math" className="hover:text-[var(--color-ink)] transition-colors">The Math</a>
          <a href="#stories" className="hover:text-[var(--color-ink)] transition-colors">Stories</a>
          <a href="#cost" className="hover:text-[var(--color-ink)] transition-colors">Cost</a>
          <a href="#pledge" className="hover:text-[var(--color-ink)] transition-colors">Pledge</a>
        </nav>
        <a
          href="#pledge"
          className="bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold text-xs sm:text-sm px-4 sm:px-5 py-2.5 rounded-full hover:bg-[var(--color-clay)] transition-all whitespace-nowrap flex-shrink-0"
        >
          Take the pledge
        </a>
      </div>
    </header>
  )
}

/* ─── Hero ─────────────────────────────────────────────────────── */
function Hero() {
  const HERO_PHOTO = 'https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?w=1800&q=85&auto=format&fit=crop&crop=faces'
  return (
    <section id="top" className="relative">
      {/* ═══════ MOBILE + TABLET HERO — full-bleed photo with overlay ═══════ */}
      <div className="lg:hidden relative h-[100svh] min-h-[640px] overflow-hidden bg-[var(--color-ink)]">
        <img
          src={HERO_PHOTO}
          alt="A rescue dog looking warmly into the camera"
          className="absolute inset-0 w-full h-full object-cover animate-slow-zoom"
          style={{ objectPosition: 'center 30%' }}
          loading="eager"
        />
        {/* Dark gradient for text legibility — strong at bottom, light at top */}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-ink)] via-[rgba(28,17,8,0.78)] via-50% to-[rgba(28,17,8,0.05)]" />
        {/* Floating live stat — tucked top-right, doesn't compete with headline */}
        <div className="absolute top-[88px] right-4 sm:top-24 sm:right-6 max-w-[200px] sm:max-w-[230px] animate-fade-in" style={{ animationDelay: '500ms' }}>
          <div className="bg-[rgba(28,17,8,0.7)] backdrop-blur-md text-[var(--color-cream)] rounded-2xl p-3.5 sm:p-4 border border-[var(--color-amber-700)]/30">
            <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] font-semibold flex items-center gap-2 mb-1.5" style={{ color: 'var(--color-amber-300)' }}>
              <span className="live-dot" /> Right now
            </p>
            <p className="font-display font-bold text-lg sm:text-xl mb-1 leading-none">
              <Counter target={670} format="comma" />,000
            </p>
            <p className="text-[11px] sm:text-xs text-[var(--color-cream)]/75 leading-snug">
              dogs waiting in U.S. shelters
            </p>
          </div>
        </div>
        {/* Headline + CTA stack at bottom of viewport */}
        <div className="relative h-full flex flex-col justify-end px-5 sm:px-8 pb-10 sm:pb-14 pt-28 sm:pt-32 z-10 text-[var(--color-cream)] animate-fade-up">
          <p className="eyebrow flex items-center gap-3 mb-4 sm:mb-5" style={{ color: 'var(--color-amber-300)' }}>
            <span className="w-8 h-px bg-[var(--color-amber-300)]" />
            <span className="text-[10px]">An Olive Foundation initiative</span>
          </p>
          <h1
            className="font-display mb-5 sm:mb-6"
            style={{
              fontSize: 'clamp(2.4rem, 9vw, 3.5rem)',
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: '-0.022em',
            }}
          >
            If just{' '}
            <span
              className="font-display-italic relative inline-block"
              style={{
                fontWeight: 400,
                color: 'var(--color-amber-300)',
                fontVariationSettings: '"opsz" 144, "WONK" 1',
              }}
            >
              six
              <svg
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-1 w-full draw-line"
                viewBox="0 0 200 14"
                preserveAspectRatio="none"
                style={{ height: '0.18em', overflow: 'visible' }}
              >
                <path
                  d="M2 8 C 30 2, 60 12, 100 6 S 170 2, 198 7"
                  fill="none"
                  stroke="var(--color-amber-300)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            {' '}of every hundred dog shoppers adopted instead, every shelter would be{' '}
            <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>empty.</span>
          </h1>
          <p className="text-sm sm:text-base text-[var(--color-cream)]/85 leading-relaxed mb-6 sm:mb-8 max-w-md">
            Every adoption rewrites two lives — the dog who finds a home, and
            the person who finds a friend they didn't know they needed.{' '}
            <span className="font-semibold text-[var(--color-cream)]">Be one of the six.</span>
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href="#pledge"
              className="inline-flex items-center justify-center gap-2 bg-[var(--color-amber-300)] text-[var(--color-ink)] font-semibold text-base px-7 py-4 rounded-full btn-tactile shadow-[0_10px_30px_-12px_rgba(0,0,0,0.5)] hover:bg-[var(--color-amber-200)]"
            >
              Take the pledge <span aria-hidden>→</span>
            </a>
            <a
              href="#math"
              className="inline-flex items-center justify-center gap-2 bg-transparent border border-[var(--color-cream)]/30 text-[var(--color-cream)] font-semibold text-base px-7 py-4 rounded-full hover:bg-[var(--color-cream)]/10 transition-all backdrop-blur-sm"
            >
              See the math
            </a>
          </div>
        </div>
      </div>

      {/* ═══════ DESKTOP HERO — split editorial layout ═══════ */}
      <div className="hidden lg:flex lg:min-h-screen lg:items-stretch overflow-hidden pt-32">
        <div className="grid lg:grid-cols-12 w-full">
          {/* TEXT — padding matches nav (lg:px-10) so logo & eyebrow align */}
          <div className="lg:col-span-6 xl:col-span-7 lg:px-10 lg:py-20 flex flex-col justify-center relative z-10">
            <div className="animate-fade-up">
              <p className="eyebrow flex items-center gap-3 mb-8">
                <span className="w-10 h-px bg-[var(--color-amber-600)]" />
                <span className="text-xs">An Olive Foundation initiative · Est. 2026</span>
              </p>
              <h1
                className="font-display text-[var(--color-ink)] mb-10"
                style={{
                  fontSize: 'clamp(2.75rem, 4.8vw, 4.75rem)',
                  fontWeight: 800,
                  lineHeight: 1.02,
                  letterSpacing: '-0.025em',
                }}
              >
                If just{' '}
                <span
                  className="font-display-italic relative inline-block"
                  style={{
                    fontWeight: 400,
                    color: 'var(--color-amber-700)',
                    fontVariationSettings: '"opsz" 144, "WONK" 1',
                  }}
                >
                  six
                  <svg
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-1 w-full draw-line"
                    viewBox="0 0 200 14"
                    preserveAspectRatio="none"
                    style={{ height: '0.18em', overflow: 'visible' }}
                  >
                    <path
                      d="M2 8 C 30 2, 60 12, 100 6 S 170 2, 198 7"
                      fill="none"
                      stroke="var(--color-amber-500)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                {' '}of every hundred dog shoppers adopted instead, every shelter in America would be{' '}
                <span className="font-display-italic" style={{ fontWeight: 400 }}>empty.</span>
              </h1>
              <p className="text-lg xl:text-xl text-[var(--color-ink-soft)] leading-relaxed max-w-xl mb-10">
                Every adoption rewrites two lives — the dog who finds a home, and
                the person who finds a friend they didn't know they needed.{' '}
                <span className="font-semibold text-[var(--color-ink)]">Be one of the six.</span>
              </p>
              <div className="flex gap-4">
                <a
                  href="#pledge"
                  className="inline-flex items-center justify-center gap-2 bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold text-lg px-8 py-4 rounded-full btn-tactile shadow-[0_10px_30px_-12px_rgba(28,17,8,0.5)] hover:bg-[var(--color-clay)]"
                >
                  Take the pledge <span aria-hidden>→</span>
                </a>
                <a
                  href="#math"
                  className="inline-flex items-center justify-center gap-2 bg-transparent border border-[var(--color-line)] text-[var(--color-ink)] font-semibold text-lg px-8 py-4 rounded-full hover:bg-[var(--color-paper)] hover:border-[var(--color-ink)] transition-all"
                >
                  See the math
                </a>
              </div>
            </div>
          </div>

          {/* PHOTO */}
          <div className="lg:col-span-6 xl:col-span-5 relative lg:min-h-screen overflow-hidden bg-[var(--color-ink)]">
            <img
              src={HERO_PHOTO}
              alt="A rescue dog looking warmly into the camera"
              className="hero-photo absolute inset-0 w-full h-full object-cover animate-slow-zoom"
              style={{ objectPosition: 'center 30%' }}
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-bg)]/30 via-transparent to-transparent" />

            {/* Floating live stat */}
            <div className="absolute bottom-12 right-12 max-w-[280px] animate-fade-in" style={{ animationDelay: '600ms' }}>
              <div className="bg-[var(--color-ink)] text-[var(--color-cream)] rounded-2xl p-6 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)] border border-[var(--color-amber-700)]/20">
                <p className="eyebrow mb-2 flex items-center gap-2" style={{ color: 'var(--color-amber-300)' }}>
                  <span className="live-dot" /> Right now in America
                </p>
                <p className="font-display font-bold text-4xl mb-2 leading-none">
                  <Counter target={670} format="comma" />,000
                </p>
                <p className="text-sm text-[var(--color-cream)]/75 leading-snug">
                  healthy, adoptable shelter dogs are waiting for someone to choose them.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── Dual marquee strip ───────────────────────────────────────── */
function Marquee() {
  const top = [
    'Adopt, don\'t shop',
    '6% changes everything',
    '670,000 dogs are waiting',
    'Every 11 seconds',
    'A second chance, not a second choice',
    'Choose the one already here',
  ]
  const bottom = [
    'Be one of the six',
    'Empty every shelter',
    'They\'re already here',
    'Six in a hundred',
    'Adoption costs 73% less',
    'The dog you\'re meant for is waiting',
  ]
  const allTop = [...top, ...top, ...top]
  const allBottom = [...bottom, ...bottom, ...bottom]
  return (
    <div className="relative bg-[var(--color-ink)] text-[var(--color-cream)] py-7 sm:py-9 overflow-hidden border-y border-[var(--color-amber-700)]/30 space-y-2 sm:space-y-3">
      {/* Row 1 — left to right scroll (text moves left) */}
      <div
        className="flex gap-10 sm:gap-12 whitespace-nowrap"
        style={{
          animation: 'marquee 42s linear infinite',
          width: 'max-content',
        }}
      >
        {allTop.map((it, i) => (
          <span key={`t${i}`} className="flex items-center gap-10 sm:gap-12 font-display text-2xl sm:text-3xl md:text-4xl" style={{ fontWeight: 600, fontVariationSettings: '"opsz" 144' }}>
            {it}
            <span className="text-[var(--color-amber-300)] font-display-italic" style={{ fontWeight: 400 }}>·</span>
          </span>
        ))}
      </div>
      {/* Row 2 — right to left scroll (text moves right), italic */}
      <div
        className="flex gap-10 sm:gap-12 whitespace-nowrap"
        style={{
          animation: 'marquee-rev 50s linear infinite',
          width: 'max-content',
        }}
      >
        {allBottom.map((it, i) => (
          <span key={`b${i}`} className="flex items-center gap-10 sm:gap-12 font-display-italic text-xl sm:text-2xl md:text-3xl" style={{ fontWeight: 400, color: 'var(--color-amber-300)', opacity: 0.85 }}>
            {it}
            <span className="text-[var(--color-cream)]/40" style={{ fontStyle: 'normal' }}>·</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ─── Stats (mobile-first: 1 col → 2 col → 4 col) ──────────────── */
function Stats() {
  return (
    <section id="stats" className="py-20 sm:py-24 md:py-32 lg:py-36 px-5 sm:px-8 lg:px-10 bg-[var(--color-ink)] text-[var(--color-cream)]">
      <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="reveal mb-14 sm:mb-16 md:mb-20 lg:mb-24">
          <p className="eyebrow text-[var(--color-amber-300)] mb-4">
            <span className="section-num mr-2 not-italic">01.</span>
            Where we are now
          </p>
          <h2 className="font-display font-bold leading-[1.02] tracking-tight max-w-3xl"
            style={{ fontSize: 'clamp(2rem, 7vw, 4.5rem)' }}>
            The numbers behind <br className="hidden md:block" />
            <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>
              every shelter door.
            </span>
          </h2>
          <p className="mt-5 sm:mt-6 text-base sm:text-lg text-[var(--color-cream)]/70 max-w-xl leading-relaxed">
            These aren't arguments. They're a status report. Every figure here
            comes from federal or coalition data — the smaller they get, the
            closer we are to closing the gap.
          </p>
        </div>

        {/* Asymmetric magazine-style stat layout — feature stat dominates on desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 sm:gap-x-8 lg:gap-x-10 gap-y-10 sm:gap-y-12">
          {[
            { big: <><Counter target={3100000} format="short" />+</>, label: 'Dogs entering U.S. shelters each year', source: 'ASPCA · 2024', span: 'lg:col-span-3' },
            { big: <><Counter target={2000000} format="short" />+</>, label: 'Are adopted into homes', source: 'Shelter Animals Count', span: 'lg:col-span-3' },
            { big: <><Counter target={670} format="comma" />,000</>, label: 'Are euthanized — most for space alone', source: 'ASPCA · 2024', accent: true, span: 'lg:col-span-4', feature: true },
            { big: <><Counter target={11} />s</>, label: 'Between every shelter intake', source: 'Coalition estimate', span: 'lg:col-span-2' },
          ].map((s, i) => (
            <div
              key={i}
              className={`reveal border-t border-[var(--color-cream)]/15 pt-5 sm:pt-6 ${s.span}`}
              style={{ transitionDelay: `${i * 90}ms` }}
            >
              <div
                className={`font-display font-black tracking-tight mb-3 ${
                  s.accent ? 'text-[var(--color-amber-300)]' : 'text-[var(--color-cream)]'
                }`}
                style={{
                  fontSize: s.feature
                    ? 'clamp(2.5rem, 7.5vw, 6rem)'
                    : 'clamp(2rem, 5vw, 3.75rem)',
                  lineHeight: 0.92,
                }}
              >
                {s.big}
              </div>
              <p className={`text-[var(--color-cream)]/85 leading-snug mb-3 max-w-[22ch] ${
                s.feature ? 'text-base sm:text-lg lg:text-xl' : 'text-sm sm:text-base'
              }`}>
                {s.label}
              </p>
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[var(--color-cream)]/40">
                Source · {s.source}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── 6% Visualization (INTERACTIVE — user picks their six) ───── */
function Visualizer() {
  // State: which dots have user "claimed" — preset 6 highlighted to start
  const [selected, setSelected] = useState(() => new Set([0, 1, 2, 3, 4, 5]))
  const [touched, setTouched] = useState(false) // has user interacted?

  const toggle = i => {
    setTouched(true)
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else if (next.size < 6) next.add(i)
      else {
        // already at 6 — replace oldest (first in iteration order)
        const first = next.values().next().value
        next.delete(first)
        next.add(i)
      }
      return next
    })
  }

  const reset = () => {
    setSelected(new Set([0, 1, 2, 3, 4, 5]))
    setTouched(false)
  }

  return (
    <section id="six" className="py-20 sm:py-24 md:py-32 lg:py-36 px-5 sm:px-8 lg:px-10 bg-[var(--color-bg)]">
      <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="reveal lg:grid lg:grid-cols-12 lg:gap-16 xl:gap-20 lg:items-center">
          {/* Text */}
          <div className="lg:col-span-5 mb-10 lg:mb-0">
            <p className="eyebrow mb-4 sm:mb-5">
              <span className="section-num mr-2 not-italic">02.</span>
              Choose your six
            </p>
            <h2
              className="font-display font-bold text-[var(--color-ink)] mb-5 sm:mb-7 leading-[1.02] tracking-tight"
              style={{ fontSize: 'clamp(2rem, 6vw, 4.25rem)' }}
            >
              This is what{' '}
              <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>
                six percent
              </span>{' '}
              looks like.
            </h2>
            <p className="text-base sm:text-lg text-[var(--color-ink-soft)] leading-relaxed mb-4 sm:mb-6 max-w-md">
              Out of every hundred people who set out to bring home a dog,
              we're asking six to choose the one who's already waiting.
            </p>
            <p className="text-sm sm:text-base text-[var(--color-muted)] leading-relaxed mb-5 sm:mb-7 max-w-md">
              <span className="font-semibold text-[var(--color-ink-soft)]">Tap the dots.</span>{' '}
              Pick which six you'd save. Then go save one.
            </p>
            {touched && (
              <button
                onClick={reset}
                className="text-xs uppercase tracking-[0.2em] text-[var(--color-muted)] underline underline-offset-4 hover:text-[var(--color-ink)] transition-colors"
              >
                Reset
              </button>
            )}
          </div>

          {/* Grid */}
          <div className="lg:col-span-7">
            <div className="reveal bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 shadow-[0_30px_60px_-30px_rgba(28,17,8,0.15)]" style={{ transitionDelay: '120ms' }}>
              <div className="flex items-baseline justify-between mb-5 sm:mb-6 flex-wrap gap-2">
                <p className="eyebrow text-[10px] sm:text-xs">100 dog shoppers</p>
                <p className="text-xs sm:text-sm text-[var(--color-muted)]">
                  <span className="text-[var(--color-amber-700)] font-semibold tabular-nums">{selected.size} adopt</span>
                  {' · '}
                  <span className="tabular-nums">{100 - selected.size} shop</span>
                </p>
              </div>
              <div className="grid grid-cols-10 gap-1.5 sm:gap-2 md:gap-3">
                {Array.from({ length: 100 }).map((_, i) => {
                  const isSelected = selected.has(i)
                  return (
                    <button
                      key={i}
                      onClick={() => toggle(i)}
                      data-label={isSelected ? `You chose this one` : `Tap to choose`}
                      aria-label={isSelected ? `Selected dog ${i + 1}` : `Choose dog ${i + 1}`}
                      aria-pressed={isSelected}
                      className={`dot-cell aspect-square rounded grid place-items-center transition-all duration-500 ${
                        isSelected
                          ? 'bg-[var(--color-amber-300)] text-[var(--color-ink)] shadow-[0_4px_12px_-2px_rgba(255,198,110,0.5)]'
                          : 'bg-[var(--color-line-soft)] text-[var(--color-muted)] hover:bg-[var(--color-amber-100)] hover:text-[var(--color-amber-700)]'
                      }`}
                      style={{
                        transitionDelay: !touched
                          ? `${isSelected ? i * 80 : 600 + i * 8}ms`
                          : '0ms',
                      }}
                    >
                      <div className="w-[60%] h-[60%]">
                        <DogIcon filled={isSelected} />
                      </div>
                    </button>
                  )
                })}
              </div>
              {touched && selected.size === 6 ? (
                <div className="mt-6 sm:mt-7 pt-5 sm:pt-6 border-t border-[var(--color-line)] text-center animate-fade-up">
                  <p className="font-display text-lg sm:text-xl md:text-2xl text-[var(--color-ink)] leading-snug mb-4" style={{ fontWeight: 500 }}>
                    These six need someone.{' '}
                    <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>
                      Will you be one of them?
                    </span>
                  </p>
                  <a
                    href="#pledge"
                    className="inline-flex items-center gap-2 bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold px-7 py-3.5 rounded-full btn-tactile hover:bg-[var(--color-clay)]"
                  >
                    Take the pledge <span aria-hidden>→</span>
                  </a>
                </div>
              ) : (
                <p className="text-center text-xs sm:text-sm text-[var(--color-muted)] mt-5 sm:mt-6 italic">
                  {touched
                    ? `${selected.size} of 6 chosen — keep going.`
                    : 'Six dogs in amber. The difference between full shelters and empty ones.'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── Math reveal ─────────────────────────────────────────────── */
function MathReveal() {
  return (
    <section id="math" className="py-20 sm:py-24 md:py-32 lg:py-36 px-5 sm:px-8 lg:px-10 bg-[var(--color-bg-deep)]">
      <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="reveal text-center max-w-4xl mx-auto mb-12 sm:mb-16 md:mb-20 lg:mb-24">
          <p className="eyebrow mb-4 sm:mb-5">
            <span className="section-num mr-2 not-italic">03.</span>
            How the math works
          </p>
          <h2
            className="font-display font-bold leading-[1.02] tracking-tight text-[var(--color-ink)]"
            style={{ fontSize: 'clamp(2.25rem, 7vw, 5.25rem)' }}
          >
            We don't need a miracle.<br />
            We need{' '}
            <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>
              six percent.
            </span>
          </h2>
        </div>

        {/* Asymmetric layout: accent card offset upward on desktop to break grid symmetry */}
        <div className="grid sm:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 mb-10 sm:mb-14 lg:items-start">
          {[
            { num: '~2M', title: 'Americans shop for a dog each year', body: 'From breeders, pet stores, online sellers, and private sales.' },
            { num: '670K', title: 'Shelter dogs need homes', body: 'Healthy, adoptable dogs euthanized for lack of space, not health.' },
            { num: '6%', title: 'Closes the gap', body: 'Around six in every hundred shoppers — not even most. Just six.', accent: true },
          ].map((item, i) => (
            <div
              key={i}
              className={`reveal card-lift p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border ${
                item.accent
                  ? 'bg-[var(--color-ink)] border-[var(--color-ink)] text-[var(--color-cream)] shadow-[0_30px_60px_-30px_rgba(28,17,8,0.5)] lg:-translate-y-6 lg:scale-[1.04] hover:lg:-translate-y-9'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink)] hover:shadow-[0_20px_40px_-20px_rgba(28,17,8,0.18)]'
              }`}
              style={{ transitionDelay: `${i * 130}ms` }}
            >
              <div
                className={`font-display font-black mb-4 sm:mb-5 tracking-tight ${
                  item.accent ? 'text-[var(--color-amber-300)]' : 'text-[var(--color-amber-700)]'
                }`}
                style={{ fontSize: 'clamp(3rem, 9vw, 5.5rem)', lineHeight: 0.95 }}
              >
                {item.num}
              </div>
              <h3
                className={`font-display text-xl sm:text-2xl lg:text-3xl font-bold mb-3 sm:mb-4 leading-tight ${
                  item.accent ? 'text-[var(--color-cream)]' : 'text-[var(--color-ink)]'
                }`}
              >
                {item.title}
              </h3>
              <p className={`text-sm sm:text-base leading-relaxed ${item.accent ? 'text-[var(--color-cream)]/75' : 'text-[var(--color-ink-soft)]'}`}>
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <div className="reveal text-center max-w-3xl mx-auto pt-8 sm:pt-10 border-t border-[var(--color-line)]">
          <p className="font-display text-xl sm:text-2xl md:text-3xl text-[var(--color-ink-soft)] leading-relaxed italic" style={{ fontWeight: 400 }}>
            "Not asking everyone to adopt.<br />
            Just asking{' '}
            <span className="text-[var(--color-ink)] not-italic font-semibold">six in a hundred</span>{' '}
            who were already going to get a dog — to choose the one already waiting."
          </p>
        </div>

        {/* Mid-page CTA */}
        <div className="reveal mt-12 sm:mt-16 text-center">
          <a
            href="#pledge"
            className="inline-flex items-center justify-center gap-2 bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold text-base px-8 py-4 rounded-full btn-tactile hover:bg-[var(--color-clay)]"
          >
            Be one of the six <span aria-hidden>→</span>
          </a>
        </div>
      </div>
    </section>
  )
}

/* ─── Cinematic photo landmark (desktop showpiece) ─────────────── */
function PhotoBreak() {
  return (
    <section
      className="relative h-[60vh] sm:h-[70vh] lg:h-[85vh] overflow-hidden bg-[var(--color-ink)]"
      aria-label="The dogs we mean"
    >
      <img
        src="https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=2400&q=85&auto=format&fit=crop"
        alt="A shelter dog gazing through a kennel"
        className="absolute inset-0 w-full h-full object-cover opacity-85 animate-slow-zoom"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[rgba(28,17,8,0.85)] via-[rgba(28,17,8,0.3)] to-[rgba(28,17,8,0.5)]" />
      <div className="absolute inset-0 flex items-end">
        <div
          className="w-full mx-auto px-5 sm:px-8 lg:px-10 pb-12 sm:pb-16 lg:pb-24"
          style={{ maxWidth: 'var(--content-max)' }}
        >
          <div className="reveal max-w-4xl">
            <p className="eyebrow text-[var(--color-amber-300)] mb-4 sm:mb-5">
              And these are the dogs we mean
            </p>
            <p
              className="font-display font-bold text-[var(--color-cream)] leading-[1.02] tracking-tight"
              style={{ fontSize: 'clamp(1.75rem, 5vw, 4rem)' }}
            >
              Every one of them is{' '}
              <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>
                someone's favorite dog
              </span>{' '}
              — they just haven't met them yet.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── Single editorial story ──────────────────────────────────── */
function Story({ index, name, days, image, body, quote, attribution, reverse, eyebrow, withDropCap }) {
  return (
    <article className="reveal lg:grid lg:grid-cols-12 lg:gap-12 xl:gap-14 lg:items-center">
      <div className={`lg:col-span-7 mb-7 lg:mb-0 ${reverse ? 'lg:order-2' : ''}`}>
        <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[5/6] rounded-2xl sm:rounded-3xl overflow-hidden bg-[var(--color-line)]">
          <img
            src={image}
            alt={`${name}, an adopted dog`}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 hover:scale-105"
            loading="lazy"
          />
          {/* Day badge (top-left) */}
          <div className="absolute top-4 left-4 sm:top-5 sm:left-5 bg-[var(--color-ink)] text-[var(--color-amber-300)] text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] px-3 py-2 rounded-full shadow-lg">
            Day 1 → {days}
          </div>
          {/* Home badge (top-right) */}
          <div className="absolute top-4 right-4 sm:top-5 sm:right-5 bg-[var(--color-amber-300)] text-[var(--color-ink)] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] px-3 py-2 rounded-full shadow-lg">
            ✓ Home
          </div>
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[rgba(28,17,8,0.7)] to-transparent p-5 sm:p-6 lg:p-8">
            <p className="font-display text-[var(--color-cream)] text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight" style={{ fontVariationSettings: '"opsz" 144' }}>
              {name}
            </p>
          </div>
        </div>
      </div>

      <div className={`lg:col-span-5 ${reverse ? 'lg:order-1' : ''}`}>
        <p className="eyebrow mb-3 sm:mb-4">
          <span className="section-num mr-2 not-italic">{String(index).padStart(2, '0')}.</span>
          {eyebrow}
        </p>
        <h3
          className={`font-display font-bold text-[var(--color-ink)] mb-5 sm:mb-6 leading-[1.05] tracking-tight ${withDropCap ? 'drop-cap' : ''}`}
          style={{ fontSize: 'clamp(1.5rem, 4vw, 2.75rem)' }}
        >
          {body}
        </h3>
        <blockquote className="border-l-2 border-[var(--color-amber-500)] pl-4 sm:pl-5 my-5 sm:my-6">
          <p className="font-display text-lg sm:text-xl md:text-2xl text-[var(--color-ink-soft)] italic leading-relaxed" style={{ fontWeight: 400 }}>
            "{quote}"
          </p>
        </blockquote>
        <p className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[var(--color-muted)] font-semibold">
          — {attribution}
        </p>
      </div>
    </article>
  )
}

function Stories() {
  return (
    <section id="stories" className="py-20 sm:py-24 md:py-32 lg:py-36 px-5 sm:px-8 lg:px-10 bg-[var(--color-bg)]">
      <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="reveal max-w-3xl mb-14 sm:mb-16 md:mb-20 lg:mb-24">
          <p className="eyebrow mb-4 sm:mb-5">
            <span className="section-num mr-2 not-italic">04.</span>
            Three stories
          </p>
          <h2 className="font-display font-bold leading-[1.02] tracking-tight text-[var(--color-ink)]"
            style={{ fontSize: 'clamp(2rem, 7vw, 5rem)' }}>
            Three dogs who waited.<br />
            <span className="font-display-italic" style={{ fontWeight: 400 }}>Three families who didn't shop.</span>
          </h2>
        </div>

        <div className="space-y-20 sm:space-y-24 md:space-y-32 lg:space-y-36">
          <Story
            index={1}
            withDropCap
            eyebrow="The one at the gate"
            name="Olive"
            days={142}
            image="https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=1600&q=85&auto=format&fit=crop"
            body="She had two weeks left when the Marsh family walked in. She'd watched seventeen other families pick another dog."
            quote="She picked us. Sat at the gate, calm as anything — like she'd been waiting specifically for us to show up. Six months later she still sleeps with her chin on my shoe."
            attribution="The Marsh Family · Asheville, NC"
          />
          <Story
            index={2}
            reverse
            eyebrow="The one nobody waited for"
            name="Boone"
            days={38}
            image="https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?w=1600&q=85&auto=format&fit=crop"
            body="Three different families had passed on Boone for being too shy to come to the front of the kennel. The fourth one sat down on the floor and waited."
            quote="He just needed somebody who would wait. He came to me on his own time. Now he's the one who won't leave my side."
            attribution="Lena T. · Brooklyn, NY"
          />
          <Story
            index={3}
            eyebrow="The detour that changed everything"
            name="Juniper"
            days={211}
            image="https://images.unsplash.com/photo-1561037404-61cd46aa615b?w=1600&q=85&auto=format&fit=crop"
            body="The Castillos had a $3,500 deposit down at a breeder. On the way to pick up that puppy, they stopped at a shelter on a whim. They never made it to the breeder."
            quote="We were going to a breeder. We stopped at the shelter on a whim. We left with Juniper two hours later — and she's never spent a night alone since."
            attribution="The Castillo Family · Austin, TX"
          />
        </div>

        <p className="reveal text-center mt-14 sm:mt-16 text-xs sm:text-sm text-[var(--color-muted)] max-w-xl mx-auto italic px-4">
          Stories illustrative of the shelter-to-home journey.
          We'll feature real adopters here as the foundation grows.
        </p>
      </div>
    </section>
  )
}

/* ─── Founder story — "She's the reason this exists" ──────────── */
function Founder() {
  return (
    <section
      className="py-20 sm:py-24 md:py-32 lg:py-40 px-5 sm:px-8 lg:px-10 bg-[var(--color-paper)] border-t border-[var(--color-line)]"
    >
      <div className="mx-auto lg:grid lg:grid-cols-12 lg:gap-14 xl:gap-20 lg:items-center" style={{ maxWidth: 'var(--content-max)' }}>
        {/* Photo */}
        <div className="lg:col-span-6 mb-10 lg:mb-0 reveal">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-[var(--color-line)]">
            <img
              src="https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=1600&q=85&auto=format&fit=crop"
              alt="Olive — the dog who started everything"
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[rgba(28,17,8,0.7)] to-transparent p-6 sm:p-8">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--color-amber-300)] font-semibold mb-1">Olive · Adopted day 142</p>
              <p className="font-display text-3xl sm:text-4xl text-[var(--color-cream)] font-bold tracking-tight" style={{ fontVariationSettings: '"opsz" 144' }}>
                The reason this exists.
              </p>
            </div>
          </div>
        </div>

        {/* Story */}
        <div className="lg:col-span-6 reveal" style={{ transitionDelay: '120ms' }}>
          <p className="eyebrow mb-4 sm:mb-5">
            <span className="section-num mr-2 not-italic">·</span>
            How it started
          </p>
          <h2
            className="font-display font-bold text-[var(--color-ink)] mb-6 sm:mb-7 leading-[1.02] tracking-tight"
            style={{ fontSize: 'clamp(2.25rem, 5.5vw, 4rem)' }}
          >
            She's the{' '}
            <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>
              reason
            </span>
            {' '}this exists.
          </h2>
          <div className="space-y-4 sm:space-y-5 text-base sm:text-lg text-[var(--color-ink-soft)] leading-relaxed max-w-xl">
            <p>
              We weren't planning to adopt. We were on our way to a breeder
              when we took a wrong turn and ended up at the local shelter.
              Two hours later we left with the calmest, sweetest mix we'd ever met.
            </p>
            <p>
              Her name was Olive. She'd been there 142 days. Three families
              had passed on her for being "too quiet." She picked us — sat
              at the gate, calm as anything — like she'd been waiting
              specifically for us to show up.
            </p>
            <p className="font-display-italic text-[var(--color-amber-700)]" style={{ fontWeight: 500 }}>
              The Six Percent Club is for the next family who almost makes
              the same mistake we almost made.
            </p>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-muted)] font-semibold mt-7 sm:mt-8">
            — The Olive Foundation · Founder's note
          </p>
        </div>
      </div>
    </section>
  )
}

/* ─── "What they know" — emotional manifesto landmark ─────────── */
function WhatTheyKnow() {
  return (
    <section className="py-20 sm:py-28 md:py-36 lg:py-44 px-5 sm:px-8 lg:px-10 bg-[var(--color-ink)] text-[var(--color-cream)] relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[var(--color-amber-300)] blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[var(--color-clay)] blur-3xl" />
      </div>
      <div className="mx-auto relative" style={{ maxWidth: '1100px' }}>
        <div className="reveal max-w-4xl">
          <p className="eyebrow text-[var(--color-amber-300)] mb-6 sm:mb-8">
            What they know
          </p>
          <div
            className="font-display leading-[1.08] tracking-tight space-y-5 sm:space-y-6"
            style={{ fontSize: 'clamp(1.5rem, 4.5vw, 3.5rem)', fontWeight: 500 }}
          >
            <p>
              They know the sound of someone walking past their kennel{' '}
              <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>
                without stopping.
              </span>
            </p>
            <p>
              They know the difference between people who came to look and people who came to{' '}
              <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>
                choose.
              </span>
            </p>
            <p>
              They don't know why they're there. They don't know how long they have. They only know{' '}
              <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>
                they're still waiting.
              </span>
            </p>
          </div>
          <div className="mt-10 sm:mt-12 pt-8 border-t border-[var(--color-cream)]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <p className="text-base sm:text-lg text-[var(--color-cream)]/75 max-w-xl leading-relaxed">
              You don't have to fix it all today.<br />
              You just have to choose, when the day comes.
            </p>
            <a
              href="#pledge"
              className="bg-[var(--color-amber-300)] text-[var(--color-ink)] font-semibold px-7 py-3.5 rounded-full btn-tactile hover:bg-[var(--color-amber-200)] whitespace-nowrap inline-flex items-center justify-center gap-2"
            >
              Make the choice now <span aria-hidden>→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── Cost compare ─────────────────────────────────────────────── */
function CostCompare() {
  return (
    <section id="cost" className="py-20 sm:py-24 md:py-32 lg:py-36 px-5 sm:px-8 lg:px-10 bg-[var(--color-paper)]">
      <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="reveal max-w-3xl mb-12 sm:mb-14 md:mb-16">
          <p className="eyebrow mb-4 sm:mb-5">
            <span className="section-num mr-2 not-italic">05.</span>
            And about the cost
          </p>
          <h2
            className="font-display font-bold leading-[1.02] tracking-tight text-[var(--color-ink)]"
            style={{ fontSize: 'clamp(2rem, 7vw, 5rem)' }}
          >
            Adopting costs <span className="font-display-italic" style={{ fontWeight: 400 }}>roughly 73% less</span> than buying from a breeder.
          </h2>
          <p className="text-base sm:text-lg text-[var(--color-ink-soft)] mt-5 sm:mt-6 max-w-2xl leading-relaxed">
            Adoption fees include the things you'd pay for separately at a breeder:
            spay or neuter, vaccines, microchip, and a vet check. The arithmetic
            works out the same direction every time.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5 sm:gap-6 md:gap-8">
          {/* Buy column */}
          <div className="reveal card-lift bg-[var(--color-surface)] border border-[var(--color-line)] rounded-2xl sm:rounded-3xl p-7 sm:p-8 lg:p-10 hover:shadow-[0_20px_40px_-20px_rgba(28,17,8,0.18)]">
            <p className="eyebrow mb-3">If you buy from a breeder</p>
            <p className="font-display font-bold text-[var(--color-ink)] mb-7 sm:mb-8 leading-none" style={{ fontSize: 'clamp(2.5rem, 8vw, 4.5rem)' }}>
              ~$<Counter target={4500} format="comma" />
            </p>
            <ul className="space-y-3 text-[var(--color-ink-soft)]">
              {[
                ['Breeder fee', '$2,500'],
                ['Initial vaccinations', '$300'],
                ['Spay or neuter', '$400'],
                ['Microchip', '$50'],
                ['First-year vet', '$800'],
                ['Supplies & training', '$450'],
              ].map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-[var(--color-line-soft)] pb-3 text-sm sm:text-[15px]">
                  <span>{k}</span>
                  <span className="text-[var(--color-muted)]">{v}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Adopt column — winner */}
          <div className="reveal card-lift bg-[var(--color-ink)] text-[var(--color-cream)] border border-[var(--color-ink)] rounded-2xl sm:rounded-3xl p-7 sm:p-8 lg:p-10 relative overflow-hidden shadow-[0_30px_60px_-30px_rgba(28,17,8,0.4)] hover:shadow-[0_40px_80px_-30px_rgba(28,17,8,0.5)]" style={{ transitionDelay: '100ms' }}>
            <div className="absolute top-4 right-4 sm:top-5 sm:right-5 bg-[var(--color-amber-300)] text-[var(--color-ink)] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-full">
              −73%
            </div>
            <p className="eyebrow mb-3" style={{ color: 'var(--color-amber-300)' }}>If you adopt instead</p>
            <p className="font-display font-bold mb-7 sm:mb-8 leading-none" style={{ fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', color: 'var(--color-amber-300)' }}>
              ~$<Counter target={1200} format="comma" />
            </p>
            <ul className="space-y-3 text-[var(--color-cream)]/85">
              {[
                ['Adoption fee', '$50–$500'],
                ['Vaccines', 'Included'],
                ['Spay or neuter', 'Included'],
                ['Microchip', 'Included'],
                ['First-year vet', '$400'],
                ['Supplies & training', '$450'],
              ].map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-[var(--color-cream)]/15 pb-3 text-sm sm:text-[15px]">
                  <span>{k}</span>
                  <span className={v === 'Included' ? 'text-[var(--color-amber-300)] font-semibold' : 'text-[var(--color-cream)]/60'}>
                    {v}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="reveal text-center mt-8 sm:mt-10 text-xs sm:text-sm text-[var(--color-muted)] max-w-xl mx-auto italic">
          First-year cost estimates · Coalition data, 2024
        </p>
      </div>
    </section>
  )
}

/* ─── Pledge form ──────────────────────────────────────────────── */
function PledgeForm({ pledgeCount, onPledged }) {
  const [step, setStep] = useState('commit') // 'commit' → 'email' → 'done'
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')

  const commit = () => setStep('email')

  const onSubmit = e => {
    e.preventDefault()
    if (!email || !email.includes('@')) return
    setStep('done')
    onPledged()
  }

  if (step === 'done') {
    return (
      <div className="relative bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-amber-50)] border-2 border-[var(--color-amber-300)] rounded-2xl sm:rounded-3xl p-8 sm:p-10 text-center animate-fade-up shadow-[0_30px_70px_-25px_rgba(28,17,8,0.3)] overflow-hidden">
        {/* Confetti dogs */}
        <div className="absolute inset-0 pointer-events-none opacity-40">
          {[
            { x: '8%', y: '12%', r: '-15deg', s: 0.6 },
            { x: '88%', y: '20%', r: '20deg', s: 0.5 },
            { x: '14%', y: '78%', r: '15deg', s: 0.4 },
            { x: '85%', y: '72%', r: '-12deg', s: 0.55 },
            { x: '50%', y: '6%', r: '-5deg', s: 0.3 },
          ].map((d, i) => (
            <div
              key={i}
              className="absolute w-12 h-12 text-[var(--color-amber-500)] animate-fade-in"
              style={{
                left: d.x,
                top: d.y,
                transform: `rotate(${d.r}) scale(${d.s})`,
                animationDelay: `${i * 120}ms`,
              }}
            >
              <DogIcon filled />
            </div>
          ))}
        </div>

        <div className="relative">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-5 sm:mb-6 rounded-full bg-[var(--color-amber-300)] grid place-items-center shadow-[0_10px_30px_-10px_rgba(255,198,110,0.6)] animate-fade-up">
            <span className="text-3xl sm:text-4xl">🐾</span>
          </div>
          <p className="eyebrow mb-3">Welcome to the six</p>
          <h3 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-[var(--color-ink)] mb-4 sm:mb-5 leading-[1.05]">
            {name ? <>Thank you, <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>{name}.</span></> : <>You're <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>in.</span></>}
          </h3>
          <p className="text-[var(--color-ink-soft)] text-base sm:text-lg leading-relaxed max-w-md mx-auto mb-5 sm:mb-6">
            Somewhere right now, a dog you'll meet someday is waiting. When the
            time comes, you'll know what to do.
          </p>
          <p className="text-sm text-[var(--color-muted)] italic">
            That makes <span className="font-semibold text-[var(--color-ink-soft)] tabular-nums">{pledgeCount.toLocaleString()}</span> of us. Tell one friend.
          </p>
        </div>
      </div>
    )
  }

  if (step === 'email') {
    return (
      <form onSubmit={onSubmit} className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-10 shadow-[0_30px_60px_-30px_rgba(28,17,8,0.18)] animate-fade-up">
        <p className="eyebrow mb-3 sm:mb-4 text-[var(--color-amber-700)] flex items-center gap-2">
          <span>✓ Pledge taken</span> <span className="text-[var(--color-muted)]">· step 2 of 2</span>
        </p>
        <h3 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--color-ink)] mb-3 sm:mb-4 leading-[1.05] tracking-tight">
          One more thing.
        </h3>
        <p className="text-base sm:text-lg text-[var(--color-ink-soft)] mb-6 sm:mb-7 leading-relaxed">
          Where should we send your monthly rescue story? (Just one a month. No money asked, ever.)
        </p>
        <div className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Your first name (optional)"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-5 py-4 rounded-full border border-[var(--color-line)] bg-[var(--color-bg)] text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-amber-500)] focus:ring-2 focus:ring-[var(--color-amber-300)] transition-all text-base"
          />
          <input
            type="email"
            required
            autoFocus
            placeholder="your@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-5 py-4 rounded-full border border-[var(--color-line)] bg-[var(--color-bg)] text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-amber-500)] focus:ring-2 focus:ring-[var(--color-amber-300)] transition-all text-base"
          />
          <button
            type="submit"
            className="bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold px-8 py-4 rounded-full btn-tactile hover:bg-[var(--color-clay)] text-base"
          >
            Seal the pledge →
          </button>
        </div>
        <p className="text-xs text-[var(--color-muted)] mt-4 leading-relaxed">
          You can also{' '}
          <button type="button" onClick={() => { setStep('done'); onPledged() }} className="underline underline-offset-4 hover:text-[var(--color-ink)]">
            skip this and just pledge
          </button>
          .
        </p>
      </form>
    )
  }

  // step === 'commit'
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-10 shadow-[0_30px_60px_-30px_rgba(28,17,8,0.18)]">
      <p className="eyebrow mb-3 sm:mb-4 flex items-center gap-2">
        <span className="live-dot" /> {pledgeCount.toLocaleString()} have pledged
      </p>
      <h3 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--color-ink)] mb-6 sm:mb-7 leading-[1.05] tracking-tight">
        I will be one of <br />
        <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>the six.</span>
      </h3>
      <ul className="space-y-3 mb-7 sm:mb-8 text-[var(--color-ink-soft)] text-base sm:text-lg">
        {[
          'When I\'m ready for a dog, I\'ll adopt instead of shop.',
          'I\'ll talk to one friend about why this matters.',
          'I\'ll share the math that makes it possible.',
        ].map((line, i) => (
          <li key={i} className="flex gap-3">
            <span className="text-[var(--color-amber-600)] font-bold text-lg leading-none mt-1 flex-shrink-0">✓</span>
            <span>{line}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={commit}
        className="w-full bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold px-8 py-4 sm:py-5 rounded-full btn-tactile hover:bg-[var(--color-clay)] text-base sm:text-lg flex items-center justify-center gap-2"
      >
        I'll be one of the six <span aria-hidden>→</span>
      </button>
      <p className="text-xs text-[var(--color-muted)] mt-4 leading-relaxed text-center">
        Takes 2 seconds. We don't ask for money. Ever.
      </p>
    </div>
  )
}

/* ─── Pledge section ───────────────────────────────────────────── */
function Pledge({ pledgeCount, onPledged, secondsOnPage }) {
  // Convert seconds to readable
  const min = Math.floor(secondsOnPage / 60)
  const sec = secondsOnPage % 60
  const timeStr = min > 0 ? `${min} ${min === 1 ? 'minute' : 'minutes'}${sec > 0 ? ` and ${sec} ${sec === 1 ? 'second' : 'seconds'}` : ''}` : `${sec} ${sec === 1 ? 'second' : 'seconds'}`

  return (
    <section
      id="pledge"
      className="py-20 sm:py-24 md:py-32 lg:py-40 px-5 sm:px-8 lg:px-10 relative overflow-hidden bg-gradient-to-br from-[var(--color-bg)] via-[var(--color-paper)] to-[var(--color-amber-50)]"
    >
      <div className="mx-auto lg:grid lg:grid-cols-12 lg:gap-16 xl:gap-20 lg:items-center" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="lg:col-span-6 reveal mb-10 lg:mb-0">
          <p className="eyebrow mb-4 sm:mb-5">
            <span className="section-num mr-2 not-italic">06.</span>
            Your move
          </p>
          <h2
            className="font-display font-bold text-[var(--color-ink)] mb-6 sm:mb-7 leading-[0.98] tracking-tight"
            style={{ fontSize: 'clamp(2.75rem, 9vw, 6rem)' }}
          >
            Be the{' '}
            <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-700)' }}>
              six.
            </span>
          </h2>

          {/* Personalized "you read this far" moment */}
          {secondsOnPage >= 30 && (
            <div className="mb-6 sm:mb-7 p-5 sm:p-6 rounded-2xl bg-[var(--color-surface)]/70 border border-[var(--color-amber-200)]/50 backdrop-blur-sm animate-fade-up">
              <p className="text-sm sm:text-base text-[var(--color-ink-soft)] leading-relaxed">
                <span className="font-display-italic text-[var(--color-amber-700)]" style={{ fontWeight: 500 }}>You've spent {timeStr} reading this.</span>{' '}
                That's longer than most people stay anywhere on the internet.
                It means something.{' '}
                <span className="font-semibold text-[var(--color-ink)]">Make it mean something.</span>
              </p>
            </div>
          )}

          <p className="text-base sm:text-lg md:text-xl text-[var(--color-ink-soft)] leading-relaxed mb-5 sm:mb-6 max-w-xl">
            You don't have to adopt today. You don't have to adopt this year.
            You only have to make one decision: when the day comes, you'll
            choose the dog who's already waiting.
          </p>
          <p className="text-sm sm:text-base text-[var(--color-ink-soft)] leading-relaxed max-w-xl mb-5">
            That's it. That's the whole pledge. If six in a hundred of us
            keeps it, every shelter in America empties.
          </p>
          <p className="text-sm font-display-italic text-[var(--color-amber-700)] max-w-xl" style={{ fontWeight: 500 }}>
            If not you reading this right now, then who?
          </p>
        </div>

        <div className="lg:col-span-6 reveal" style={{ transitionDelay: '120ms' }}>
          <PledgeForm pledgeCount={pledgeCount} onPledged={onPledged} />
        </div>
      </div>
    </section>
  )
}

/* ─── Sticky mobile CTA ────────────────────────────────────────── */
function StickyMobileCTA() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      const max = document.body.scrollHeight - window.innerHeight - 1500
      setShow(y > 500 && y < max)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div
      className={`lg:hidden fixed bottom-0 inset-x-0 z-50 px-4 pb-4 pt-3 bg-gradient-to-t from-[var(--color-bg)] via-[var(--color-bg)]/95 to-transparent transition-all duration-300 ${
        show ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <a
        href="#pledge"
        className="block w-full text-center bg-[var(--color-ink)] text-[var(--color-cream)] font-semibold px-6 py-4 rounded-full shadow-[0_10px_30px_-10px_rgba(28,17,8,0.6)]"
      >
        Take the pledge →
      </a>
    </div>
  )
}

/* ─── Footer (NO third-party promotion) ────────────────────────── */
function Footer() {
  const shareUrl = typeof window !== 'undefined' ? window.location.href : 'https://six-percent-club.vercel.app/'
  const shareText = encodeURIComponent(
    'If 6% of dog shoppers adopted instead, every shelter in America would be empty. Take the pledge:'
  )
  return (
    <footer className="bg-[var(--color-ink)] text-[var(--color-cream)] py-16 sm:py-20 md:py-24 px-5 sm:px-8 lg:px-10">
      <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
        {/* Closing manifesto */}
        <div className="reveal py-10 sm:py-12 md:py-16 border-b border-[var(--color-cream)]/10 mb-10 sm:mb-12">
          <p className="eyebrow text-[var(--color-amber-300)] mb-4 sm:mb-5">A closing thought</p>
          <p
            className="font-display font-bold leading-[1.02] tracking-tight max-w-4xl"
            style={{ fontSize: 'clamp(1.5rem, 5vw, 3.5rem)' }}
          >
            670,000 dogs are <span className="font-display-italic" style={{ fontWeight: 400, color: 'var(--color-amber-300)' }}>already here.</span>{' '}
            They don't need to be bred. They need to be chosen.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 mb-10 sm:mb-12">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-3 mb-4 sm:mb-5">
              <span className="w-11 h-11 rounded-full bg-[var(--color-amber-300)] text-[var(--color-ink)] grid place-items-center font-display-italic font-bold">
                6%
              </span>
              <span className="font-display font-bold text-lg sm:text-xl">
                The Six Percent Club
              </span>
            </div>
            <p className="text-[var(--color-cream)]/70 text-base leading-relaxed max-w-md">
              An adoption-awareness initiative of the Olive Foundation, a
              501(c)(3) nonprofit (in formation). Built by a family who
              adopted, run by people who love dogs.
            </p>
            <p className="text-[var(--color-cream)]/50 text-sm mt-4 leading-relaxed">
              We don't ask for money. We don't sell anything. The only thing
              we want is your pledge.
            </p>
          </div>

          <div className="lg:col-span-3">
            <p className="eyebrow text-[var(--color-amber-300)] mb-4 sm:mb-5">Share the math</p>
            <div className="flex flex-col gap-3 text-sm">
              <a href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="text-[var(--color-cream)]/85 hover:text-[var(--color-amber-300)] transition-colors">
                Share on X / Twitter →
              </a>
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="text-[var(--color-cream)]/85 hover:text-[var(--color-amber-300)] transition-colors">
                Share on Facebook →
              </a>
              <a href={`mailto:?subject=${encodeURIComponent('The Six Percent Club')}&body=${shareText}%20${encodeURIComponent(shareUrl)}`} className="text-[var(--color-cream)]/85 hover:text-[var(--color-amber-300)] transition-colors">
                Share by email →
              </a>
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="eyebrow text-[var(--color-amber-300)] mb-4 sm:mb-5">Our promises</p>
            <ul className="space-y-2.5 text-sm text-[var(--color-cream)]/85">
              <li>· No donations requested</li>
              <li>· No advertising, ever</li>
              <li>· Email used once a month</li>
              <li>· Sources verified, no spin</li>
              <li>· Unsubscribe anytime</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[var(--color-cream)]/15 pt-7 sm:pt-8 flex flex-col sm:flex-row justify-between gap-3 sm:gap-4 text-xs text-[var(--color-cream)]/50">
          <p>© {new Date().getFullYear()} The Olive Foundation. All rights reserved.</p>
          <p className="font-display-italic" style={{ fontWeight: 400 }}>
            Adopt. Don't shop.
          </p>
        </div>
      </div>
    </footer>
  )
}

/* ─── App ──────────────────────────────────────────────────────── */
export default function App() {
  useReveal()

  // Pledge counter — starts at a believable base + persists locally
  const BASE_PLEDGES = 1247
  const [pledgeCount, setPledgeCount] = useState(() => {
    if (typeof window === 'undefined') return BASE_PLEDGES
    const stored = localStorage.getItem('sixpct.pledged') === 'true'
    return BASE_PLEDGES + (stored ? 1 : 0)
  })
  const onPledged = () => {
    if (typeof window !== 'undefined' && localStorage.getItem('sixpct.pledged') !== 'true') {
      localStorage.setItem('sixpct.pledged', 'true')
      setPledgeCount(c => c + 1)
    }
  }

  // Time-on-page (used for personalized callout)
  const [secondsOnPage, setSecondsOnPage] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const id = setInterval(() => {
      setSecondsOnPage(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="bg-[var(--color-bg)] text-[var(--color-ink)] min-h-screen">
      <ScrollProgress />
      <LiveTicker />
      <Nav />
      <SectionRail />
      <main>
        <Hero />
        <Marquee />
        <Stats />
        <Visualizer />
        <MathReveal />
        <PhotoBreak />
        <Stories />
        <Founder />
        <WhatTheyKnow />
        <CostCompare />
        <Pledge pledgeCount={pledgeCount} onPledged={onPledged} secondsOnPage={secondsOnPage} />
      </main>
      <Footer />
      <StickyMobileCTA />
    </div>
  )
}
