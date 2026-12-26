'use client'
import { useState } from 'react'
import { catalogueCopy } from '@/lib/catalogue'
import type { Locale } from '@/lib/locales'
type Photo = {url:string;alt:string}
export function ProductGallery({photos,locale}: {photos:Photo[];locale:Locale}) {
 const [selected,setSelected]=useState(0)
 const words=catalogueCopy(locale),photo=photos[selected] || photos[0]
 if(!photo) return null
 return <section className="product-gallery" aria-label={words.gallery}>
  <div className="gallery-stage"><img src={photo.url} alt={photo.alt} width="1200" height="900"/><span className="gallery-counter" aria-live="polite">{String(selected+1).padStart(2,'0')} / {String(photos.length).padStart(2,'0')}</span></div>
  {photos.length>1 && <div className="gallery-thumbnails">{photos.map((photo,index)=><button type="button" key={photo.url} aria-label={photo.alt} aria-pressed={selected===index} onClick={()=>setSelected(index)}><img src={photo.url} alt="" loading="lazy" width="200" height="150"/></button>)}</div>}
  <p className="gallery-caption">{words.galleryNote}</p>
 </section>
}
