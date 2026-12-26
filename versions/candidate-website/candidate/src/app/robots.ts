import type { MetadataRoute } from 'next'
import { indexable } from '@/lib/seo'
import { robotRules } from '@/lib/seo-policy.mjs'
export const dynamic = 'force-dynamic'
export default function robots(): MetadataRoute.Robots {
  return robotRules(indexable())
}
