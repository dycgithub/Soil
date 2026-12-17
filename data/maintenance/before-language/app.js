'use strict'
const $ = s => document.querySelector(s)
const modes = ['domains','technologies','letters','types']
const trees = [], cache = new Map(), opened = new Set()
function stored(key, fallback) {
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback}
  catch {return fallback}
}
function save(key, value) {
  try {localStorage.setItem(key, JSON.stringify(value))}
  catch {console.warn('浏览器禁用了本地存储，本次更改仅在当前页面有效。')}
}
const pref = {layout:0,lang:0,size:100,dark:false,...stored('prefs',{})}
const stars = new Set(stored('stars',[]))
let data, mode = 0, current, local = false, only = false, result = [], page = 1, version = 0

function loadLocalData() {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='data/offline.js'
    script.onload=()=>window.lexiconData ? resolve() : reject(Error('离线数据无效'))
    script.onerror=()=>reject(Error('缺少 data/offline.js，请保留完整项目目录'))
    document.head.append(script)
  })
}
function get(path) {
  if (window.lexiconData) {
    const value=window.lexiconData[path]
    if (value==null) throw Error(path)
    if (typeof value==='string') window.lexiconData[path]=JSON.parse(value)
    return window.lexiconData[path]
  }
  if (!cache.has(path)) cache.set(path, fetch('data/'+path).then(r => {
    if (!r.ok) throw Error(path)
    return r.json()
  }).catch(e => {cache.delete(path); throw e}))
  return cache.get(path)
}
function element(tag, text, cls) {
  const el = document.createElement(tag)
  if (text != null) el.textContent = text
  if (cls) el.className = cls
  return el
}
function pressed(el, active) { el.setAttribute('aria-pressed', active) }
function button(label, fn, active, cls) {
  const b = element('button', label, cls)
  b.onclick = fn
  if (active != null) pressed(b, active)
  return b
}
function indexTree(nodes, m, manifest) {
  const map = new Map()
  function visit(list, parent) {
    for (const n of list) {
      n.parent = parent
      if (n.expanded) opened.add(n)
      n.rows = []
      map.set(n.id,n)
      visit(n.children || [],n)
    }
  }
  visit(nodes)
  const refs = manifest.categories.map(id => map.get(id))
  for (const row of manifest.rows) {
    if (m === 2) {
      const c = row[0][0].toUpperCase()
      map.get(/^[A-Z]$/.test(c) ? c : '#').rows.push(row)
    } else {
      for (const id of row[[4,5,0,6][m]]) {
        for (let n = refs[id]; n; n = n.parent) {
          if (n.rows[n.rows.length-1] !== row) n.rows.push(row)
        }
      }
    }
  }
}
function sidebar() {
  const side = $('aside')
  side.setAttribute('aria-label',mode===4?'抽样范围':$("nav").children[mode].textContent+'分类')
  side.replaceChildren()
  if (mode === 4) {
    for (const [flag,name] of [[false,'全部词条'],[true,current.name]]) {
      const line = element('div',null,'branch')
      line.append(button(name,()=>{local=flag;scope.value=flag?'current':'all';sidebar();refresh()},flag===local,'node'))
      side.append(line)
    }
    return
  }
  function draw(list,depth) {
    for (const n of list) {
      const line = element('div',null,'branch')
      line.style.setProperty('--level',depth)
      const open = opened.has(n)
      if (n.children?.length) {
        const arrow = button(open?'▾':'▸',()=>{
          if(open) opened.delete(n)
          else opened.add(n)
          sidebar()
        },null,'arrow')
        arrow.setAttribute('aria-expanded',open)
        arrow.setAttribute('aria-label',(open?'折叠':'展开')+n.name)
        line.append(arrow)
      } else if (depth) line.append(element('span',null,'blank'))
      line.append(button(n.name,()=>{
        current=n
        if(query.value.trim()) scope.value='current'
        if(n.children?.length) opened.add(n)
        sidebar()
        refresh()
      },current===n,'node'))
      line.lastChild.dataset.count=n.rows.length.toLocaleString()
      side.append(line)
      if(open) draw(n.children,depth+1)
    }
  }
  draw(trees[mode],0)
}
function switchMode(m) {
  mode=m
  local=m===4 && scope.value==='current'
  if(m!==4) {
    if(!trees[m][0].rows) indexTree(trees[m],m,data)
    function initial(list) {
      for (const n of list) {
        if (n.initial && n.rows.length) return n
        const child=initial(n.children || [])
        if (child) return child
      }
    }
    current=initial(trees[m]) || trees[m].find(n=>n.rows.length) || trees[m][0]
    for(let n=current.parent;n;n=n.parent) opened.add(n)
  }
  document.querySelectorAll('nav > button').forEach((b,i)=>pressed(b,i===m))
  $('aside').scrollTop=0
  sidebar()
  $('aside .node[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  refresh()
}
function sample(rows) {
  const picked = new Set()
  for(let i=Math.max(0,rows.length-100); i<rows.length; i++) {
    const j=Math.floor(Math.random()*(i+1))
    picked.add(picked.has(j)?i:j)
  }
  const out=Array.from(picked,i=>rows[i])
  for(let i=out.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1))
    ;[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s_‐‑–—-]+/g,' ').trim()
}
function prepareSearch(rows) {
  for(const r of rows) {
    r.names=normalize(r[0])+'\n'+normalize(r[7])
    r.aliases=r.length>8 ? normalize(r.slice(8).join(' | ')) : ''
  }
}
function searchRows(rows,query) {
  const q=normalize(query)
  if(!q) return rows
  const words=q.split(' ')
  const buckets=[[],[],[],[],[]]
  for(const r of rows) {
    const name=r.names
    let rank=0
    for(const word of words) {
      const pos=name.indexOf(word)
      if(pos<0) {
        if(!r.aliases.includes(word)) {rank=-1;break}
        rank=4
      } else if(pos===0 || name[pos-1]==='\n') rank=Math.max(rank,1)
      else rank=Math.max(rank,' ./(:'.includes(name[pos-1])?2:3)
    }
    if(rank<0) continue
    if(name.startsWith(q+'\n') || name.endsWith('\n'+q)) rank=0
    else if(name.startsWith(q) || name.includes('\n'+q)) rank=1
    buckets[rank].push(r)
  }
  return buckets.flat()
}
const query=$('#query'),scope=$('#scope')
let timer
function refresh() {
  clearTimeout(timer)
  const random=mode===4
  const searching=!!normalize(query.value)
  const global=searching ? scope.value==='all' : random&&!local
  let rows=global?data.rows:current.rows
  if(only) rows=rows.filter(r=>stars.has(r[1]))
  if(searching) rows=searchRows(rows,query.value)
  result=random?sample(rows):rows
  const title=global?'全库':current.name
  $('h1').textContent=(random?'随机 · ':'')+title+(searching?' · 搜索结果':'')
  $('#again').hidden=!random
  pressed($('#stars'),only)
  render(1)
}
async function terms(rows) {
  const ids=new Set(rows.map(r=>r[2]))
  const groups=new Map(await Promise.all(Array.from(ids,async i=>[i,await get(data.files[i])])))
  return rows.map(r=>groups.get(r[2])[r[3]])
}
function names(t,lang=pref.lang) {
  return lang===0?[t.en,t.zh]:[lang===1?t.zh:t.en]
}
function term(t,i) {
  const el=element('div',null,'term')
  el.dataset.row=(page-1)*pref.size+i+1
  for(const v of names(t)) el.append(element('span',v))
  const b=button('',()=>{
    if(stars.has(t.id)) stars.delete(t.id)
    else stars.add(t.id)
    save('stars',[...stars])
    if(only) {
      result=result.filter(r=>stars.has(r[1]))
      render(page,false)
    } else update()
  })
  function update() {
    const on=stars.has(t.id)
    b.textContent=on?'★':'☆'
    b.setAttribute('aria-label',(on?'取消收藏':'收藏')+t.zh)
    pressed(b,on)
  }
  update()
  el.append(b)
  return el
}
function slice() {return result.slice((page-1)*pref.size,page*pref.size)}
async function render(p,reset=true) {
  const ticket=++version
  const pages=Math.ceil(result.length/pref.size)
  page=Math.max(1,Math.min(p,pages))
  $('#count').textContent=result.length.toLocaleString()+' 条'
  $('#copy').disabled=$('#export').disabled=!result.length
  const bar=$('#pages'), box=$('section')
  bar.replaceChildren()
  if(pages>1) {
    const jump=(label,i)=>{
      const b=button(label,()=>render(i),i===page)
      b.disabled=i<1||i>pages
      bar.append(b)
    }
    jump('‹',page-1)
    let prev=0
    for(const i of new Set([1,page-2,page-1,page,page+1,page+2,pages])) {
      if(i<1||i>pages) continue
      if(i-prev>1) bar.append('…')
      jump(i,i)
      prev=i
    }
    jump('›',page+1)
  }
  try {
    const list=await terms(slice())
    if(ticket!==version) return
    box.className=pref.layout?'tags':''
    box.replaceChildren(...list.map(term))
    if(!list.length) box.append(element('p',query.value.trim()?'没有匹配的词条':only?'此范围内暂无收藏':'此分类暂无词条'))
    if(reset) $('main').scrollTop=0
  } catch(e) {if(ticket===version) box.textContent='加载失败，请核对数据文件并刷新。'+e.message}
}
function settings() {
  document.documentElement.classList.toggle('dark',pref.dark)
  $('#theme').textContent=pref.dark?'☀ 浅色':'☾ 深色'
  $('#size').value=pref.size
  for(const key of ['layout','lang']) Array.from($('#'+key).children).forEach((b,i)=>{
    pressed(b,pref[key]===i)
    b.onclick=()=>{pref[key]=i;settings();render(page)}
  })
  save('prefs',pref)
}
function serialize(list,format) {
  if(format==='JSON') return JSON.stringify(list,null,2)
  if(format==='CSV') {
    const keys=['id','en','zh','domains','technologies','types','aliases']
    const quote=v=>'"'+String(v).replaceAll('"','""')+'"'
    return '\uFEFF'+keys.join(',')+'\r\n'+list.map(t=>keys.map(k=>quote(Array.isArray(t[k])?t[k].join('|'):t[k]||'')).join(',')).join('\r\n')
  }
  return list.map(t=>'- '+names(t).join(' · ')).join('\n')
}
async function start() {
  settings()
  if(location.protocol==='file:') await loadLocalData()
  const [manifest,...lists]=await Promise.all([get('manifest.json'),...modes.map(k=>get('taxonomy/'+k+'.json'))])
  data=manifest
  trees.push(...lists)
  prepareSearch(data.rows)
  document.querySelectorAll('nav > button').forEach((b,i)=>b.onclick=()=>switchMode(i))
  query.oninput=e=>{
    clearTimeout(timer)
    if(!e.isComposing) timer=setTimeout(refresh,90)
  }
  query.oncompositionend=()=>{clearTimeout(timer);timer=setTimeout(refresh,90)}
  scope.onchange=()=>{
    if(mode===4) {local=scope.value==='current';sidebar()}
    refresh()
  }
  document.addEventListener('keydown',e=>{
    if(e.isComposing) return
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
      e.preventDefault()
      query.focus()
      query.select()
    } else if(e.key==='Escape' && query.value) {
      e.preventDefault()
      query.value=''
      refresh()
    } else if(e.target===query && e.key==='Enter') refresh()
  })
  $('#stars').onclick=()=>{only=!only;refresh()}
  $('#again').onclick=refresh
  $('#theme').onclick=()=>{pref.dark=!pref.dark;settings()}
  $('#size').onchange=e=>{pref.size=Number(e.target.value);settings();render(1)}
  $('#copy').onclick=async e=>{
    const b=e.target
    try {
      const list=await terms(slice())
      await navigator.clipboard.writeText(list.map(t=>names(t).join('\t')).join('\n'))
      b.textContent='已复制'
    } catch {b.textContent='复制失败'}
    setTimeout(()=>b.textContent='复制本页',1500)
  }
  $('#export').onchange=async e=>{
    const format=e.target.value
    e.target.value=''
    if(!format) return
    try {
      const body=serialize(await terms(result),format)
      const a=element('a')
      a.href=URL.createObjectURL(new Blob([body],{type:'application/octet-stream'}))
      a.download='terms.'+(format==='Markdown'?'md':format.toLowerCase())
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    } catch {alert('导出失败，请检查数据文件')}
  }
  switchMode(0)
}
start().catch(e=>$('h1').textContent='词库加载失败 · '+e.message)


