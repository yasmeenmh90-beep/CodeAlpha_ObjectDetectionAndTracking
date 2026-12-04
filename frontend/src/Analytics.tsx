import ReportStudio from './ReportStudio'
import DetectionHistory from './DetectionHistory'
export default function Analytics({history=false}:{history?:boolean}){return history?<DetectionHistory/>:<ReportStudio/>}
