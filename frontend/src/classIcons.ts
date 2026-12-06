import type {LucideIcon} from 'lucide-react'
import {User,Car,Bus,Truck,Bike,TrafficCone,Dog,Cat,Bird,Smartphone,Laptop,Package,Boxes} from 'lucide-react'
const ICONS:Record<string,LucideIcon>={person:User,car:Car,bus:Bus,truck:Truck,bicycle:Bike,motorcycle:Bike,'traffic light':TrafficCone,'stop sign':TrafficCone,dog:Dog,cat:Cat,bird:Bird,horse:Dog,'cell phone':Smartphone,laptop:Laptop,tv:Laptop,backpack:Package,handbag:Package,suitcase:Package}
/** Icon for a COCO class label; generic box for anything unmapped. */
export const iconFor=(label:string):LucideIcon=>ICONS[label]??Boxes
export const classColors=['#e2bd77','#42d8ef','#b39aff','#63d9a6','#fa8d9e','#f5a76c']
export const latencyTone=(ms:number)=>ms<60?'fast':ms<150?'ok':'slow'
