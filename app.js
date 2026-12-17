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
  catch {console.warn(ui('storageDisabled'))}
}
const pref = {layout:0,lang:0,size:100,dark:false,...stored('prefs',{})}
const stars = new Set(stored('stars',[]))
let data, mode = 0, current, local = false, only = false, result = [], page = 1, version = 0
let copyState = ''

const uiText = {
  browse: ['浏览方式','Browse modes'],
  domains: ['知识领域','Knowledge Domains'],
  technologies: ['技术栈','Technology Stack'],
  letters: ['A–Z','A–Z'],
  types: ['类型','Term Types'],
  random: ['随机','Random'],
  all: ['全库','Entire Library'],
  current: ['当前分类','Current Category'],
  searchPlaceholder: ['搜索中英文、别名或缩写','Search Chinese, English, aliases, or abbreviations'],
  searchLabel: ['搜索术语','Search terms'],
  loading: ['载入中…','Loading…'],
  resample: ['重新随机','Resample'],
  favorites: ['☆ 仅收藏','☆ Favorites only'],
  light: ['☀ 浅色','☀ Light'],
  dark: ['☾ 深色','☾ Dark'],
  list: ['列表','List'],
  tags: ['标签','Tags'],
  copy: ['复制本页','Copy Page'],
  copied: ['已复制','Copied'],
  copyFailed: ['复制失败','Copy failed'],
  export: ['导出当前结果','Export current results'],
  perPage: [' / 页',' / page'],
  sizeLabel: ['每页数量','Items per page'],
  scopeLabel: ['搜索范围','Search scope'],
  exportLabel: ['导出当前结果','Export current results'],
  pages: ['分页','Pagination'],
  sampleScope: ['抽样范围','Sample scope'],
  allTerms: ['全部词条','All terms'],
  collapse: ['折叠','Collapse '],
  expand: ['展开','Expand '],
  randomPrefix: ['随机 · ','Random · '],
  searchResults: [' · 搜索结果',' · Search results'],
  countSuffix: [' 条',' terms'],
  unfavorite: ['取消收藏','Remove favorite '],
  favorite: ['收藏','Favorite '],
  noMatch: ['没有匹配的词条','No matching terms'],
  noStars: ['此范围内暂无收藏','No favorites in this scope'],
  noTerms: ['此分类暂无词条','No terms in this category'],
  loadFailed: ['加载失败，请核对数据文件并刷新。','Failed to load. Check the data files and refresh. '],
  lexiconFailed: ['词库加载失败 · ','Failed to load the lexicon · '],
  offlineInvalid: ['离线数据无效','Offline data is invalid'],
  offlineMissing: ['缺少 data/offline.js，请保留完整项目目录','Missing data/offline.js. Keep the full project folder.'],
  storageDisabled: ['浏览器禁用了本地存储，本次更改仅在当前页面有效。','Local storage is disabled. Changes last only for this page.'],
  exportFailed: ['导出失败，请检查数据文件','Export failed. Check the data files.']
}
function englishUI() { return pref.lang === 2 }
function ui(key) {
  const pair = uiText[key]
  return englishUI() ? pair[1] : pair[0]
}
function categoryLabel(name) {
  if (!englishUI() || name == null) return name
  if (name.includes(' · ')) return name.split(' · ')[0]
  return (typeof categoryEn === 'object' && categoryEn[name]) || name
}
function applyChrome() {
  document.documentElement.lang = englishUI() ? 'en' : 'zh-CN'
  document.title = englishUI() ? 'Soil' : '土壤'
  const navButtons = document.querySelectorAll('nav > button')
  ;['domains','technologies','letters','types','random'].forEach((key,i) => {
    if (navButtons[i]) navButtons[i].textContent = ui(key)
  })
  $('nav').setAttribute('aria-label', ui('browse'))
  scope.options[0].textContent = ui('all')
  scope.options[1].textContent = ui('current')
  scope.setAttribute('aria-label', ui('scopeLabel'))
  query.placeholder = ui('searchPlaceholder')
  query.setAttribute('aria-label', ui('searchLabel'))
  if ($('h1').textContent === '载入中…' || $('h1').textContent === 'Loading…') $('h1').textContent = ui('loading')
  $('#again').textContent = ui('resample')
  $('#stars').textContent = ui('favorites')
  const layout = $('#layout').children
  layout[0].textContent = ui('list')
  layout[1].textContent = ui('tags')
  for (const opt of $('#size').options) opt.textContent = opt.value + ui('perPage')
  $('#size').setAttribute('aria-label', ui('sizeLabel'))
  if (!copyState) $('#copy').textContent = ui('copy')
  else $('#copy').textContent = ui(copyState)
  $('#export').options[0].textContent = ui('export')
  $('#export').setAttribute('aria-label', ui('exportLabel'))
  $('#pages').setAttribute('aria-label', ui('pages'))
  const lang = $('#lang').children
  lang[0].textContent = '中英'
  lang[1].textContent = '中文'
  lang[2].textContent = 'English'
}

function loadLocalData() {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='data/offline.js'
    script.onload=()=>window.lexiconData ? resolve() : reject(Error(ui('offlineInvalid')))
    script.onerror=()=>reject(Error(ui('offlineMissing')))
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
  side.setAttribute('aria-label',mode===4?ui('sampleScope'):$("nav").children[mode].textContent+(englishUI()?' categories':'分类'))
  side.replaceChildren()
  if (mode === 4) {
    for (const [flag,name] of [[false,ui('allTerms')],[true,categoryLabel(current.name)]]) {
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
      const shown = categoryLabel(n.name)
      if (n.children?.length) {
        const arrow = button(open?'▾':'▸',()=>{
          if(open) opened.delete(n)
          else opened.add(n)
          sidebar()
        },null,'arrow')
        arrow.setAttribute('aria-expanded',open)
        arrow.setAttribute('aria-label',(open?ui('collapse'):ui('expand'))+shown)
        line.append(arrow)
      } else if (depth) line.append(element('span',null,'blank'))
      line.append(button(shown,()=>{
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
  const title=global?ui('all'):categoryLabel(current.name)
  $('h1').textContent=(random?ui('randomPrefix'):'')+title+(searching?ui('searchResults'):'')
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
    b.setAttribute('aria-label',(on?ui('unfavorite'):ui('favorite'))+(englishUI()?t.en:t.zh))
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
  $('#count').textContent=result.length.toLocaleString()+ui('countSuffix')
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
    if(!list.length) box.append(element('p',query.value.trim()?ui('noMatch'):only?ui('noStars'):ui('noTerms')))
    if(reset) $('main').scrollTop=0
  } catch(e) {if(ticket===version) box.textContent=ui('loadFailed')+e.message}
}
function settings() {
  document.documentElement.classList.toggle('dark',pref.dark)
  applyChrome()
  $('#theme').textContent=pref.dark?ui('light'):ui('dark')
  $('#size').value=pref.size
  for(const key of ['layout','lang']) Array.from($('#'+key).children).forEach((b,i)=>{
    pressed(b,pref[key]===i)
    b.onclick=()=>{
      pref[key]=i
      settings()
      if(key==='lang' && data) {sidebar(); refresh()}
      else render(page)
    }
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
      copyState='copied'
      b.textContent=ui('copied')
    } catch {copyState='copyFailed'; b.textContent=ui('copyFailed')}
    setTimeout(()=>{copyState=''; b.textContent=ui('copy')},1500)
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
    } catch {alert(ui('exportFailed'))}
  }
  switchMode(0)
}
start().catch(e=>$('h1').textContent=ui('lexiconFailed')+e.message)
