import { writeFile } from 'node:fs/promises'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const payload = await getPayload({ config })
const data: Record<string, unknown> = { settings: await payload.findGlobal({slug:'site-settings',locale:'en',fallbackLocale:false}) }
for (const collection of ['products','projects','articles'] as const) data[collection] = (await payload.find({collection,locale:'en',fallbackLocale:false,limit:100})).docs
await writeFile('research/cms-source-en.json',JSON.stringify(data,null,2))
await payload.destroy()
