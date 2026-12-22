import type {calculatePartyPlayProgress} from "@/lib/partyplay-progress";
import {getReactionRewards} from "@/lib/zagraj-reaction-rewards";
type Progress=ReturnType<typeof calculatePartyPlayProgress>;
export type ProgressSnapshot={userId:string;progression:Progress;verifiedRewardLevel:number|null};
// Display-only comparison of authenticated account snapshots. Not an XP award
// endpoint and not proof that a particular match caused the observed changes.
export function compareProgressSnapshots(before:ProgressSnapshot,after:ProgressSnapshot){
 if(!before.userId||before.userId!==after.userId)return null;
 const a=before.progression,b=after.progression;
 const keys=["games","wins","polowanieBadges","partyPlayBadges"] as const;
 const breakdown=Object.fromEntries(keys.map(k=>[k,b.xpBreakdown[k]-a.xpBreakdown[k]])) as Record<typeof keys[number],number>;
 if(!Number.isFinite(b.xp-a.xp)||keys.some(k=>!Number.isFinite(breakdown[k])||breakdown[k]<0)||b.xp<a.xp)return null;
 const earned=new Set(a.badges.filter(x=>x.earned).map(x=>x.code));
 const previous=before.verifiedRewardLevel,current=after.verifiedRewardLevel;
 const verified=previous!==null&&current!==null&&Number.isInteger(previous)&&Number.isInteger(current)&&previous>=1&&current<=15&&current>=previous;
 return {xpChange:b.xp-a.xp,breakdown,previousLevel:a.level.level,currentLevel:b.level.level,levelProgress:b.levelProgress,xpToNextLevel:b.xpToNextLevel,newBadges:b.badges.filter(x=>x.earned&&!earned.has(x.code)),newReactions:verified?getReactionRewards(current!).filter(x=>x.unlockLevel>previous!&&x.unlockLevel<=current!):[],verifiedLevelChange:verified&&current!>previous!?{previousLevel:previous!,verifiedLevel:current!}:null};
}
