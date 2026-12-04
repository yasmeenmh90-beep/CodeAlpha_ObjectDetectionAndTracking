export function recordingFormat(supported:(mime:string)=>boolean){
 return ['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(supported)??''
}
export function downloadBlob(blob:Blob,name:string){
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export async function composeFrame(canvas:HTMLCanvasElement,frame:HTMLDivElement){
 const image=frame.querySelector('img');if(!image?.complete||!image.naturalWidth)throw Error('Wait for an inference frame')
 const svg=frame.querySelector('svg.cinema-overlay');const source=image.src
 const w=image.naturalWidth,h=image.naturalHeight
 const overlay=svg?new XMLSerializer().serializeToString(svg):null
 const base=new Image();base.src=source;await base.decode()
 let layer:HTMLImageElement|null=null
 if(overlay){const copy=new DOMParser().parseFromString(overlay,'image/svg+xml').documentElement;copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('width',String(w));copy.setAttribute('height',String(h));const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));try{layer=new Image();layer.src=url;await layer.decode()}finally{URL.revokeObjectURL(url)}}
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable')
 ctx.drawImage(base,0,0,w,h);if(layer)ctx.drawImage(layer,0,0,w,h)
}
