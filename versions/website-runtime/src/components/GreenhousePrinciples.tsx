'use client'
import { t } from '@/lib/translate'
import dynamic from 'next/dynamic'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Box, Droplets, Fan, MousePointer2, Pause, Play, RotateCcw, Sun, Wind } from 'lucide-react'
import type { Locale } from '@/lib/locales'
import { principleModes, principlesCopy, type PrincipleMode } from '@/lib/greenhouse-principles'

const GreenhouseScene = dynamic(() => import('./GreenhouseScene'), { ssr: false })
const icons = { ventilation: Wind, cooling: Fan, shading: Sun, irrigation: Droplets }
export function GreenhousePrinciples({ locale, full = false }: { locale: Locale; full?: boolean }) {
  const c = principlesCopy(locale), prefix = useId().replace(/:/g, '')
  const [mode, setMode] = useState<PrincipleMode>('ventilation')
  const [level, setLevel] = useState(65)
  const [enabled, setEnabled] = useState(true)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [visible, setVisible] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [cutaway, setCutaway] = useState(true)
  const [resetView, setResetView] = useState(0)
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update(); query.addEventListener('change', update)
    const observer = new IntersectionObserver(entries => { setVisible(entries[0].isIntersecting); if (entries[0].isIntersecting) setLoaded(true) }, { rootMargin: '100px' })
    if (root.current) observer.observe(root.current)
    return () => { query.removeEventListener('change', update); observer.disconnect() }
  }, [])
  const active = c.modes[mode], amount = enabled ? level / 100 : 0, operating = amount > 0
  const style = { '--flow-duration': `${3.5 - amount * 2.5}s`, '--fan-duration': `${2 - amount * 1.7}s` } as CSSProperties
  function select(next: PrincipleMode) { setMode(next); setLevel(65); setEnabled(true) }
  return <section ref={root} id="greenhouse-principles" className="principles-section section" style={style}>
    <div className="container"><div className="principles-heading"><div><span className="eyebrow">{t("GREENHOUSE IN MOTION", locale)}</span><h2>{c.title}</h2><p>{c.intro}</p></div>{!full && <Link className="underlined-link" href={`/${locale}/technology`}>{c.explore}<ArrowUpRight size={17} /></Link>}</div>
      <div className="principles-demo"><div className="principles-modes" aria-label={locale === 'zh' ? '选择温室系统' : t("Choose a greenhouse system", locale)}>{principleModes.map(key => { const Icon = icons[key]; return <button type="button" key={key} aria-pressed={mode === key} onClick={() => select(key)}><span className="principles-mode-number" aria-hidden="true">0{principleModes.indexOf(key) + 1}</span><Icon size={19} /><span>{c.modes[key].name}</span></button> })}</div>
        <div className="principles-workspace"><div className="principles-visual"><div className="principles-visual-top"><span><i />{sceneReady ? c.modelBadge : c.badge}</span><button type="button" onClick={() => setPaused(!paused)} disabled={reduced} aria-label={paused ? c.play : c.pause}>{paused || reduced ? <Play size={15} /> : <Pause size={15} />}<span>{paused ? c.play : c.pause}</span></button></div>
          <div className="principles-scene-heading"><div><span>JINGYANG / {String(principleModes.indexOf(mode) + 1).padStart(2, '0')}</span><h3>{active.name}</h3></div><div className="principles-view-controls" aria-label={c.modelView}><button type="button" aria-pressed={cutaway} onClick={() => setCutaway(true)}>{c.cutaway}</button><button type="button" aria-pressed={!cutaway} onClick={() => setCutaway(false)}>{c.exterior}</button><button type="button" onClick={() => setResetView(value => value + 1)} aria-label={c.resetView} title={c.resetView}><RotateCcw size={14} /></button></div></div>
          <div className={`principles-scene${sceneReady ? ' scene-ready' : ''}${paused || reduced || !visible ? ' motion-paused' : ''}${operating ? '' : ' system-idle'}`} data-mode={mode} data-level={enabled ? level : 0}>
            <div className="principles-fallback" aria-hidden={sceneReady}><GreenhouseDiagram mode={mode} amount={amount} label={c.diagram} stateLabel={`${active.name} · ${Math.round(amount * 100)}%`} prefix={prefix} /></div>
            {loaded && <GreenhouseScene mode={mode} amount={amount} animate={!paused && !reduced && visible && operating} visible={visible} reduced={reduced} cutaway={cutaway} resetView={resetView} label={`${c.diagram} ${c.dragHint}`} onReady={setSceneReady} />}
            <div className="principles-stage-corner" aria-hidden="true"><Box size={15} /><span>JY / 04</span></div>
          </div>
          <div className="principles-stage-footer"><span className="principles-drag-hint"><MousePointer2 size={13} />{sceneReady ? c.dragHint : c.badge}</span><span className="principles-level"><i className={!operating ? 'inactive' : ''} />{enabled ? c.enabled : c.disabled}<b>{Math.round(amount * 100)}%</b></span></div>
          <ul className="principles-legend">{active.legend.map((label, i) => <li key={label}><span className={`legend-mark legend-${mode}-${i}`} />{label}</li>)}</ul>
        </div>
        <div className="principles-control"><span className="eyebrow">{String(principleModes.indexOf(mode) + 1).padStart(2, '0')} / {t("SYSTEM", locale)}</span><h3>{active.name}</h3><p className="principles-description">{active.description}</p>
          <label className="principles-switch"><span>{enabled ? c.enabled : c.disabled}</span><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} aria-label={c.toggle} /><span className="switch-track" aria-hidden="true" /></label>
          <label className="principles-range"><span>{active.control}<output>{level}%</output></span><input type="range" min="0" max="100" step="5" value={level} disabled={!enabled} onChange={e => setLevel(Number(e.target.value))} aria-label={active.control} /></label>
          <div className="principles-observation" aria-live="polite"><b>{c.outcome}</b><p>{!enabled ? c.off : !operating ? c.zero : active.observation}</p></div>
          <button type="button" className="principles-reset" onClick={() => { setLevel(65); setEnabled(true); setPaused(false); setCutaway(true); setResetView(value => value + 1) }}><RotateCcw size={14} />{c.reset}</button>
        </div></div>
        <div className="principles-process"><h3>{c.operation}</h3><ol>{active.steps.map((step, i) => <li key={step}><span>{i + 1}</span>{step}</li>)}</ol></div>
      </div><p className="principles-note">{c.note}{reduced && <span> {c.reduced}</span>}</p>
    </div>
  </section>
}
function Plant({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}><ellipse cx="0" cy="7" rx="24" ry="9" fill="#acbaa0" opacity=".35" /><path d="M0 0V-65" stroke="#4c864b" strokeWidth="3" /><path d="M0-18C-32-21-34-44-22-42C-8-41-4-27 0-22M0-38C25-41 31-61 18-59C5-57 3-46 0-42M0-57C-21-62-20-79-10-75C0-71 1-65 0-57" fill="#6ca75b" /><path d="M0-4C25-8 34-24 22-25C10-25 3-13 0-8" fill="#86b96b" /></g>
}
function GreenhouseDiagram({ mode, amount, label, stateLabel, prefix }: { mode: PrincipleMode; amount: number; label: string; stateLabel: string; prefix: string }) {
  const running = amount > 0, vent = mode === 'ventilation' ? amount : 0
  const shade = mode === 'shading' ? amount : 0, cooling = mode === 'cooling', watering = mode === 'irrigation'
  const airflow = (mode === 'ventilation' || cooling) && running
  return <svg className="greenhouse-diagram" viewBox="0 0 900 470" role="img" aria-labelledby={`${prefix}-title ${prefix}-desc`}>
    <title id={`${prefix}-title`}>{label}</title><desc id={`${prefix}-desc`}>{stateLabel}</desc>
    <defs>
      <linearGradient id={`${prefix}-glass`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dff0ed" stopOpacity=".7" /><stop offset="1" stopColor="#b9d4d0" stopOpacity=".14" /></linearGradient>
      <linearGradient id={`${prefix}-floor`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e8eedc" /><stop offset="1" stopColor="#cbd8bc" /></linearGradient>
      <pattern id={`${prefix}-mesh`} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#5e8e59" /><path d="M0 0H8M0 0V8" stroke="#b5cfa1" strokeWidth="1" /></pattern>
      <pattern id={`${prefix}-pad`} width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill={cooling && running ? '#78bacc' : '#b3c8c8'} /><path d="M2 0V7" stroke="#e0eff0" strokeWidth="2" /></pattern>
      <marker id={`${prefix}-blue`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 9 5 0 9" fill="none" stroke="#4d9fb9" strokeWidth="2" /></marker>
      <marker id={`${prefix}-warm`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 9 5 0 9" fill="none" stroke="#d78d55" strokeWidth="2" /></marker>
    </defs>
    <ellipse cx="468" cy="397" rx="355" ry="42" fill="#c6d5d0" opacity=".23" />
    <path d="M160 390H680L790 330H270Z" fill={`url(#${prefix}-floor)`} stroke="#bacbb4" />
    {[0,1,2,3,4,5].map(i => <path key={i} d={`M${178+i*85} 390l110-60`} stroke="#b7c8a7" strokeWidth="15" opacity=".5" />)}
    <path d="M270 165 400 85 530 165 660 85 790 165V330H270Z" fill={`url(#${prefix}-glass)`} stroke="#90aaa5" strokeWidth="2" />
    <path d="M680 220 790 165V330L680 390Z" fill={`url(#${prefix}-glass)`} stroke="#90aaa5" strokeWidth="2" />
    <path d="M160 220 290 140 400 85 270 165ZM290 140 420 220 530 165 400 85ZM420 220 550 140 660 85 530 165ZM550 140 680 220 790 165 660 85Z" fill={`url(#${prefix}-glass)`} stroke="#8ca8a5" strokeWidth="2" />
    <g stroke="#c1d4d0" strokeWidth="1.5"><path d="M205 194 315 139M250 166 360 111M335 168 445 113M378 195 488 140M465 194 575 139M510 166 620 111M595 168 705 113M638 195 748 140" /><path d="M270 270H790M350 135V330M440 110V330M530 165V330M610 116V330M700 110V330" /></g>
    <g className="diagram-sun" opacity={mode === 'shading' ? 1 : .35} fill="none" stroke="#d7b164" strokeWidth="2"><circle cx="780" cy="54" r="23" fill="#f3d590" stroke="none" />{[0,1,2].map(i => <g key={i}><path d={`M${725+i*52} 90l-36 83`} className={mode === 'shading' && running ? 'sun-ray' : ''} /><path d={`M${687+i*52} 179l-40 95`} opacity={1-shade*.85} /></g>)}</g>
    <g opacity={shade > 0 ? 1 : .13} className="shade-assembly"><path d="M179 222H675L785 166H289Z" fill="none" stroke="#8a9f7f" strokeWidth="2" /><path className="shade-screen" d={`M179 222H${179+496*shade}L${289+496*shade} 166H289Z`} fill={`url(#${prefix}-mesh)`} stroke="#5e8e59" strokeWidth="2" /><path d={`M${179+496*shade} 222l110-56`} stroke="#496e43" strokeWidth="5" /></g>
    {[0,1,2,3,4].map(i => <Plant key={`back-${i}`} x={309+i*83} y={321} scale={.7} />)}
    {[0,1,2,3,4,5].map(i => <Plant key={`front-${i}`} x={225+i*73} y={371} scale={.9} />)}
    <g className="irrigation-pipes" opacity={watering ? 1 : .18} fill="none" stroke="#5dabc0" strokeWidth="5"><path d="M112 357H197L300 303H665M197 357H641" />{running && watering && <path className="water-flow" d="M112 357H197L300 303H665M197 357H641" stroke="#d5f5ff" strokeWidth="2" strokeDasharray="8 13" />}</g>
    <g opacity={watering ? 1 : .3}><rect x="76" y="290" width="54" height="73" rx="9" fill="#dfedf0" stroke="#80a9b4" strokeWidth="2" /><path d="M80 324H126V351Q103 360 80 351Z" fill="#87c5d5" /><path d="M91 289V276H116V289" fill="none" stroke="#80a9b4" strokeWidth="3" /><circle cx="147" cy="357" r="13" fill="#eff5f6" stroke="#80a9b4" strokeWidth="2" /><path d="M142 351 154 357 142 363Z" fill="#80a9b4" /></g>
    {watering && running && <g fill="#5aaac7">{[0,1,2,3,4,5].map(i => <g key={i} className="irrigation-drop" style={{ animationDelay: `${i*-.3}s` }}><path d={`M${225+i*73} 352q-7 10 0 13q7-3 0-13`} /><path d={`M${309+i*65} 298q-5 8 0 11q5-3 0-11`} /></g>)}</g>}
    <g fill="none" stroke="#7e9c96" strokeWidth="3"><path d="M160 390V220L290 140 420 220 550 140 680 220V390M420 220V390M290 140 400 85M550 140 660 85M160 220H680M235 174V390M345 174V390M495 174V390M605 174V390M680 305 790 247M680 220 790 165M680 390 790 330" /></g>
    <g className="roof-vents" stroke="#597f77" strokeWidth="2.5" fill="#d4eae2">{[0,260].map(offset => <g key={offset} transform={`translate(${offset} 0)`}><path d="M305 150 344 174 431 130 392 106Z" opacity=".35" /><path d={`M305 150 344 ${174-vent*42} 431 ${130-vent*42} 392 106Z`} /><path d={`M344 174V${174-vent*42}M431 130V${130-vent*42}`} /></g>)}</g>
    <path d="M164 257 189 243V333L164 347Z" fill={`url(#${prefix}-pad)`} stroke={cooling ? '#5698a9' : '#8fa8a5'} strokeWidth="2" />
    <g opacity={cooling ? 1 : .35} transform="translate(700 286)"><ellipse rx="29" ry="35" fill="#ecf3f1" stroke="#7f9b95" strokeWidth="3" /><g className={cooling && running ? 'fan-blades' : ''} fill="#6d9992">{[0,120,240].map(angle => <path key={angle} transform={`rotate(${angle})`} d="M0 0C-21-9-25-29-10-25C1-22 8-10 0 0Z" />)}</g><circle r="5" fill="#315c52" /></g>
    {airflow && <g fill="none" strokeWidth="3" opacity={.45+amount*.55} strokeLinecap="round"><path className="air-flow" d={cooling ? 'M130 280C260 245 380 263 480 276S630 306 745 275' : 'M110 302C220 268 270 322 355 292S480 270 534 263'} stroke="#4d9fb9" strokeDasharray="12 13" markerEnd={`url(#${prefix}-blue)`} /><path className="air-flow flow-secondary" d={cooling ? 'M135 314C290 293 360 331 470 318S610 332 745 310' : 'M110 330C200 316 254 351 300 308S342 260 369 229'} stroke="#4d9fb9" strokeDasharray="12 13" markerEnd={`url(#${prefix}-blue)`} />{!cooling && <><path className="air-flow warm-flow" d="M360 266C380 236 389 210 395 165S408 97 448 65" stroke="#d78d55" strokeDasharray="10 13" markerEnd={`url(#${prefix}-warm)`} /><path className="air-flow warm-flow" d="M574 263C614 234 647 197 653 156S670 97 706 65" stroke="#d78d55" strokeDasharray="10 13" markerEnd={`url(#${prefix}-warm)`} /></>}</g>}
  </svg>
}
