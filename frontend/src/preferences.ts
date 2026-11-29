export type Preferences={motion:boolean;density:'comfortable'|'compact';confidence:number}
export const defaults:Preferences={motion:true,density:'comfortable',confidence:.5}
export function readPreferences():Preferences{
 try{const p=JSON.parse(localStorage.getItem('visiontrack.preferences')??'{}');return {motion:typeof p.motion==='boolean'?p.motion:true,density:p.density==='compact'?'compact':'comfortable',confidence:typeof p.confidence==='number'&&p.confidence>=.05&&p.confidence<=.95?p.confidence:.5}}catch{return {...defaults}}
}
export function savePreferences(p:Preferences){try{localStorage.setItem('visiontrack.preferences',JSON.stringify(p))}catch{/* session only */}}
