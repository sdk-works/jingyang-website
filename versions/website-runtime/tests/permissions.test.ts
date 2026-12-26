import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hasPermission,allPermissions,isRoot} from '../src/lib/permissions'
test('root administrator keeps all capabilities',()=>{
 const root={id:2,email:'admin@jyaigreenhouse.com',permissions:[]}
 assert.ok(isRoot(root));for(const permission of allPermissions)assert.ok(hasPermission(root,permission))
})
test('module permissions do not grant account administration',()=>{
 const editor={email:'editor@example.invalid',permissions:['content']}
 assert.ok(hasPermission(editor,'content'));assert.equal(hasPermission(editor,'users'),false)
 assert.equal(hasPermission(editor,'inquiries'),false);assert.equal(hasPermission(null,'users'),false)
 assert.equal(hasPermission({email:'staff@example.invalid',permissions:[]},'content'),false)
})
