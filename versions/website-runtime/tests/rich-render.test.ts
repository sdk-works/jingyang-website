import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import ContentBody from '../src/components/ContentBody'
const text=(value:string)=>({type:'text',version:1,text:value,format:0,detail:0,mode:'normal',style:''})
const paragraph=(value:string)=>({type:'paragraph',version:1,children:[text(value)]})
test('rich renderer outputs headings, tables and escaped text on the server',()=>{
 const bodyRich={root:{type:'root',version:1,children:[{type:'heading',version:1,tag:'h2',children:[text('参数表')]},{type:'table',version:1,children:[{type:'tablerow',version:1,children:[{type:'tablecell',version:1,colSpan:1,rowSpan:1,headerState:1,children:[paragraph('材料')]},{type:'tablecell',version:1,colSpan:1,rowSpan:1,headerState:0,children:[paragraph('<script>not executable</script>')]}]}]}]}}
 const html=renderToStaticMarkup(createElement(ContentBody,{doc:{bodyRich}}))
 assert.match(html,/<h2/);assert.match(html,/<table/);assert.match(html,/<th/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/)
})
