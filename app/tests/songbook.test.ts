import test from "node:test"
import assert from "node:assert/strict"
import {songbook,saveAssignment} from "../src/studio/songbook.ts"
import {newProject} from "../src/storage/project.ts"

test("songbook scopes assignments by project, escapes imported text and preserves old notes",()=>{
 const records=new Map<string,string>()
 const memory={getItem:(k:string)=>records.get(k)??null,setItem:(k:string,v:string)=>records.set(k,v)}
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,"localStorage")
 Object.defineProperty(globalThis,"localStorage",{value:memory,configurable:true})
 try{
  const first=newProject("one","<name>"),other=newProject("two")
  memory.setItem("pr-journal-v1",JSON.stringify({one:"An old notebook"}))
  saveAssignment(first,"Pulse","</textarea><img src=x>")
  const html=songbook(first,"")
  assert.match(html,/&lt;name&gt;/)
  assert.match(html,/&lt;img src=x&gt;/)
  assert.doesNotMatch(html,/<img/)
  assert.match(html,/Pulse/)
  assert.match(memory.getItem("pr-songbook-v2:one")!,/An old notebook/)
  assert.doesNotMatch(songbook(other,""),/Pulse/)
  assert.throws(()=>saveAssignment(other,"Chorus","   "))
 }finally{
  if(descriptor)Object.defineProperty(globalThis,"localStorage",descriptor)
  else Reflect.deleteProperty(globalThis,"localStorage")
 }
})
