import { readFile, writeFile } from 'node:fs/promises'
const languages = ['es', 'fr', 'ar', 'ru'] as const
const dictionaries = languages.map(() => ({} as Record<string, string>))
for (const [index, row] of (await readFile('research/translation-rows.tsv', 'utf8')).split('\n').entries()) {
  if (!row) continue
  const columns = row.split('\t').map(value => value.replaceAll('\\n', '\n'))
  if (columns.length !== 5 || columns.some(value => !value)) throw new Error(`Invalid translation row ${index + 1}`)
  for (let i = 0; i < languages.length; i++) dictionaries[i][columns[0]] = columns[i + 1]
}
for (let i = 0; i < languages.length; i++) await writeFile(`src/lib/translations/${languages[i]}.json`, JSON.stringify(dictionaries[i], null, 2) + '\n')
console.log(`Generated ${Object.keys(dictionaries[0]).length} strings for ${languages.join(', ')}`)
