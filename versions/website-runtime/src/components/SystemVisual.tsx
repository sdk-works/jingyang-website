import { CircuitBoard, Fan, Sun, Layers, ThermometerSun, CloudFog, Droplets, Wind } from 'lucide-react'
import { systemSlugs } from '@/lib/catalogue'
const icons = [CircuitBoard,Fan,Sun,Layers,ThermometerSun,CloudFog,Droplets,Wind]
export function SystemVisual({ slug, title, compact=false }: {slug:string;title:string;compact?:boolean}) {
 const index = systemSlugs.indexOf(slug as typeof systemSlugs[number])
 const Icon = icons[Math.max(0,index)]
 return <div className={`system-visual${compact?' compact':''}`} aria-hidden="true"><div className="system-grid-lines"/><span className="system-index">{String(Math.max(0,index)+1).padStart(2,'0')}</span><div className="system-orbit"><Icon strokeWidth={1} /></div>{!compact && <span className="system-visual-title">{title}</span>}</div>
}
