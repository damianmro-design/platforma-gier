export const ZAGRAJ_PROFILE_FRAMES=[
 {id:"classic",label:"Klasyczna",unlockLevel:1,color:"#71717A"},
 {id:"neon",label:"Neonowa",unlockLevel:3,color:"#A78BFA"},
 {id:"fire",label:"Ognista",unlockLevel:5,color:"#F97316"},
 {id:"electric",label:"Elektryczna",unlockLevel:7,color:"#22D3EE"},
 {id:"gold",label:"Złota",unlockLevel:10,color:"#EAB308"},
 {id:"legendary",label:"Legendarna",unlockLevel:15,color:"#E879F9"},
] as const;
export type ProfileFrameId=typeof ZAGRAJ_PROFILE_FRAMES[number]["id"];
export function getProfileFrames(level:number){
 const safe=Number.isFinite(level)?Math.max(1,Math.min(15,Math.floor(level))):1;
 return ZAGRAJ_PROFILE_FRAMES.map(frame=>({...frame,unlocked:frame.unlockLevel<=safe}));
}
export function resolveProfileFrame(id:unknown,verifiedLevel:number){
 return getProfileFrames(verifiedLevel).find(frame=>frame.id===id&&frame.unlocked)??ZAGRAJ_PROFILE_FRAMES[0];
}
