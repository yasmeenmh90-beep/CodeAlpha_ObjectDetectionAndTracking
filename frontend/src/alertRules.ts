import {contains} from './zonePro.ts'
import type {Region} from './zonePro'
export type Rule={threshold:number;label:string;severity:'info'|'warning'|'critical';region:Region|null}
export type Sample={objects?:{label:string;bbox:number[];id?:string}[];width?:number;height?:number;count:number;latency_ms:number}
export function evaluate(rule:Rule,s:Sample){const objects=(s.objects??[]).filter(o=>!rule.label||o.label===rule.label);const count=objects.length;const restricted=rule.region&&s.width&&s.height?objects.filter(o=>contains({x:(o.bbox[0]+o.bbox[2])/2/s.width!,y:o.bbox[3]/s.height!},rule.region!.points)).length:0;return {count,restricted,conditions:[...(count>=rule.threshold?['Object count ≥ '+rule.threshold]:[]),...(restricted?['Restricted area: '+rule.region!.name]:[])]}}
