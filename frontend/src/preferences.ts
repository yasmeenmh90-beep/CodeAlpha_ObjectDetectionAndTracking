export const themes={
 gold:{name:'Royal Gold',ink:'#080a10',panel:'#151c29',accent:'#e2bd77',secondary:'#42d8ef'},
 cyan:{name:'Cyber Cyan',ink:'#080e18',panel:'#172b3b',accent:'#42d8ef',secondary:'#a3e6ff'},
 violet:{name:'Neon Violet',ink:'#100b1c',panel:'#2d2045',accent:'#b39aff',secondary:'#e6a9ff'},
 emerald:{name:'Emerald Intelligence',ink:'#071310',panel:'#18352c',accent:'#63d9a6',secondary:'#a3e8d2'},
 crimson:{name:'Crimson Elite',ink:'#14090d',panel:'#352029',accent:'#ff8799',secondary:'#ffc4a3'},
 platinum:{name:'Arctic Platinum',ink:'#10151d',panel:'#303a48',accent:'#d5e3f5',secondary:'#9bbcff'}
} as const
export type Theme=keyof typeof themes
export type Preferences={motion:boolean;density:'comfortable'|'compact';confidence:number;theme:Theme;accent:string;fontScale:number;font:'system'|'mono';shortcuts:boolean}
export const defaults:Preferences={motion:true,density:'comfortable',confidence:.5,theme:'gold',accent:'',fontScale:100,font:'system',shortcuts:true}
export function normalizePreferences(raw:unknown):Preferences{
 const p=raw&&typeof raw==='object'?raw as Record<string,unknown>:{}
 return {motion:typeof p.motion==='boolean'?p.motion:true,density:p.density==='compact'?'compact':'comfortable',confidence:typeof p.confidence==='number'&&p.confidence>=.05&&p.confidence<=.95?p.confidence:.5,theme:typeof p.theme==='string'&&Object.prototype.hasOwnProperty.call(themes,p.theme)?p.theme as Theme:'gold',accent:typeof p.accent==='string'&&/^#[0-9a-f]{6}$/i.test(p.accent)?p.accent:'',fontScale:typeof p.fontScale==='number'&&p.fontScale>=85&&p.fontScale<=125?p.fontScale:100,font:p.font==='mono'?'mono':'system',shortcuts:typeof p.shortcuts==='boolean'?p.shortcuts:true}
}
export function readPreferences():Preferences{try{return normalizePreferences(JSON.parse(localStorage.getItem('visiontrack.preferences')??'{}'))}catch{return {...defaults}}}
export function savePreferences(p:Preferences){try{localStorage.setItem('visiontrack.preferences',JSON.stringify(p))}catch{/* session only */}}
