export const themes={
 gold:{name:'Royal Gold',ink:'#080a10',panel:'#151c29',accent:'#e2bd77',secondary:'#42d8ef'},
 cyan:{name:'Cyber Cyan',ink:'#080e18',panel:'#172b3b',accent:'#42d8ef',secondary:'#a3e6ff'},
 violet:{name:'Neon Violet',ink:'#100b1c',panel:'#2d2045',accent:'#b39aff',secondary:'#e6a9ff'},
 emerald:{name:'Emerald Intelligence',ink:'#071310',panel:'#18352c',accent:'#63d9a6',secondary:'#a3e8d2'},
 crimson:{name:'Crimson Elite',ink:'#14090d',panel:'#352029',accent:'#ff8799',secondary:'#ffc4a3'},
 platinum:{name:'Arctic Platinum',ink:'#10151d',panel:'#303a48',accent:'#d5e3f5',secondary:'#9bbcff'}
} as const
export type Theme=keyof typeof themes

/** Workspaces that can be chosen as the startup page. Must match section titles in App.tsx. */
export const startPages=['Overview','Detection Studio','Tracking Lab','Zone Intelligence','Analytics','Performance Lab','Detection History','Multi-Camera','Settings'] as const
export type StartPage=typeof startPages[number]
export const refreshOptions=[2,5,10,30] as const
export const speedOptions=[.25,.5,1,1.5,2] as const
export const resolutionOptions=[320,480,640,960] as const

export type Overlay={boxes:boolean;labels:boolean;ids:boolean;scores:boolean;trails:boolean;glow:boolean;hud:boolean;mode:'all'|'traffic'|'people'}
export type Preferences={
 // appearance
 theme:Theme;accent:string;font:'system'|'mono';fontScale:number;density:'comfortable'|'compact';radius:'sharp'|'rounded'|'soft';contrast:boolean;motion:boolean
 // workspace behaviour
 startPage:StartPage;navCollapsed:boolean;refreshSeconds:number;shortcuts:boolean
 // inference defaults
 confidence:number;iou:number;resolution:number
 // tracking & playback defaults
 algorithm:'bytetrack'|'deep_sort';playbackSpeed:number
 // overlay defaults for studio viewports
 overlay:Overlay;inspector:boolean
}
export const defaultOverlay:Overlay={boxes:true,labels:true,ids:true,scores:true,trails:true,glow:true,hud:true,mode:'all'}
export const defaults:Preferences={theme:'gold',accent:'',font:'system',fontScale:100,density:'comfortable',radius:'rounded',contrast:false,motion:true,startPage:'Overview',navCollapsed:false,refreshSeconds:5,shortcuts:true,confidence:.5,iou:.7,resolution:640,algorithm:'bytetrack',playbackSpeed:1,overlay:defaultOverlay,inspector:true}

const bool=(v:unknown,d:boolean)=>typeof v==='boolean'?v:d
const range=(v:unknown,min:number,max:number,d:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:d
const pick=<T,>(v:unknown,allowed:readonly T[],d:T)=>allowed.includes(v as T)?v as T:d

export function normalizePreferences(raw:unknown):Preferences{
 const p=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw as Record<string,unknown>:{}
 const o=p.overlay&&typeof p.overlay==='object'&&!Array.isArray(p.overlay)?p.overlay as Record<string,unknown>:{}
 return {
  theme:typeof p.theme==='string'&&Object.prototype.hasOwnProperty.call(themes,p.theme)?p.theme as Theme:'gold',
  accent:typeof p.accent==='string'&&/^#[0-9a-f]{6}$/i.test(p.accent)?p.accent:'',
  font:p.font==='mono'?'mono':'system',
  fontScale:range(p.fontScale,85,125,100),
  density:p.density==='compact'?'compact':'comfortable',
  radius:pick(p.radius,['sharp','rounded','soft'] as const,'rounded'),
  contrast:bool(p.contrast,false),
  motion:bool(p.motion,true),
  // 'Live Studio' and 'Video Intelligence' were merged into 'Detection Studio' (Phase 36).
  startPage:pick(p.startPage==='Live Studio'||p.startPage==='Video Intelligence'?'Detection Studio':p.startPage==='Model Playground'||p.startPage==='System Monitor'?'Performance Lab':p.startPage,startPages,'Overview'),
  navCollapsed:bool(p.navCollapsed,false),
  refreshSeconds:pick(p.refreshSeconds,refreshOptions as readonly number[],5),
  shortcuts:bool(p.shortcuts,true),
  confidence:range(p.confidence,.05,.95,.5),
  iou:range(p.iou,.1,.95,.7),
  resolution:pick(p.resolution,resolutionOptions as readonly number[],640),
  algorithm:p.algorithm==='deep_sort'?'deep_sort':'bytetrack',
  playbackSpeed:pick(p.playbackSpeed,speedOptions as readonly number[],1),
  overlay:{boxes:bool(o.boxes,true),labels:bool(o.labels,true),ids:bool(o.ids,true),scores:bool(o.scores,true),trails:bool(o.trails,true),glow:bool(o.glow,true),hud:bool(o.hud,true),mode:pick(o.mode,['all','traffic','people'] as const,'all')},
  inspector:bool(p.inspector,true)
 }
}
export const PREFERENCES_KEY='visiontrack.preferences'
export function readPreferences():Preferences{try{return normalizePreferences(JSON.parse(localStorage.getItem(PREFERENCES_KEY)??'{}'))}catch{return structuredClone(defaults)}}
export function savePreferences(p:Preferences){try{localStorage.setItem(PREFERENCES_KEY,JSON.stringify(p))}catch{/* session only */}}

/** Count how many settings differ from defaults (overlay flags counted individually). */
export function changedCount(p:Preferences):number{
 let n=0
 for(const k of Object.keys(defaults) as (keyof Preferences)[]){
  if(k==='overlay'){for(const ok of Object.keys(defaultOverlay) as (keyof Overlay)[])if(p.overlay[ok]!==defaultOverlay[ok])n++}
  else if(p[k]!==defaults[k])n++
 }
 return n
}
/** Local workspace data keys managed by VisionTrack. */
export const storageKeys=[{key:PREFERENCES_KEY,label:'Preferences'},{key:'visiontrack.zones.v1',label:'Zone configuration'},{key:'visiontrack.alerts',label:'Multi-camera alert history'}] as const
