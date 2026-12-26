import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changedFields } from '../src/lib/audit'
test('audit includes changed business fields and excludes credentials and raw customer messages', () => {
  assert.deepEqual(changedFields({title:'old',status:'draft'}, {title:'new',status:'published',password:'REDACTED_ARCHIVE_SECRET',token:'secret',message:'customer data'}), ['title','status'])
})
