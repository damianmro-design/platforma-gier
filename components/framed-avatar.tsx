import {PartyPlayAvatar} from "@/components/partyplay-avatar";
import {resolveProfileFrame} from "@/lib/zagraj-profile-frames";
export default function FramedAvatar({id,size=64,frameId,verifiedLevel=1}:{id:string;size?:number;frameId?:string;verifiedLevel?:number}){
 const frame=resolveProfileFrame(frameId,verifiedLevel);
 // Awatar przycinamy do koła, żeby jego kwadratowe tło nie wystawało poza ramkę.
 return <span className="relative inline-flex shrink-0 items-center justify-center rounded-full" style={{width:size+12,height:size+12,border:"3px solid "+frame.color,boxShadow:frame.id==="classic"?undefined:"0 0 0 2px "+frame.color+"40"}}><span className="inline-flex overflow-hidden rounded-full" style={{width:size,height:size}}><PartyPlayAvatar id={id} size={size}/></span></span>;
}
