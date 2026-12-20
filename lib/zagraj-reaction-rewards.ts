// Rewards follow the existing PARTYPLAY_LEVELS, not a separate XP system.
// Presentation catalog only: server authorization must independently enforce unlocks.
export const ZAGRAJ_REACTION_REWARDS = [
  {
    "emoji": "🎮",
    "label": "Gramy!",
    "unlockLevel": 1
  },
  {
    "emoji": "😂",
    "label": "Padłem!",
    "unlockLevel": 1
  },
  {
    "emoji": "🔥",
    "label": "Ogień!",
    "unlockLevel": 1
  },
  {
    "emoji": "🎯",
    "label": "W punkt!",
    "unlockLevel": 1
  },
  {
    "emoji": "🏆",
    "label": "Mistrz!",
    "unlockLevel": 2
  },
  {
    "emoji": "🤯",
    "label": "Szok!",
    "unlockLevel": 3
  },
  {
    "emoji": "🎲",
    "label": "Ryzykuję!",
    "unlockLevel": 4
  },
  {
    "emoji": "🤡",
    "label": "Ale wtopa!",
    "unlockLevel": 5
  },
  {
    "emoji": "💀",
    "label": "Game over",
    "unlockLevel": 6
  },
  {
    "emoji": "🧠",
    "label": "Geniusz!",
    "unlockLevel": 7
  },
  {
    "emoji": "🃏",
    "label": "Blef!",
    "unlockLevel": 8
  },
  {
    "emoji": "⏱️",
    "label": "Czas ucieka!",
    "unlockLevel": 9
  },
  {
    "emoji": "💰",
    "label": "Milioner!",
    "unlockLevel": 10
  },
  {
    "emoji": "🎤",
    "label": "Oddaję głos!",
    "unlockLevel": 11
  },
  {
    "emoji": "⚡",
    "label": "Błyskawica!",
    "unlockLevel": 12
  },
  {
    "emoji": "👀",
    "label": "Obserwuję!",
    "unlockLevel": 13
  },
  {
    "emoji": "🧨",
    "label": "Ale bomba!",
    "unlockLevel": 14
  },
  {
    "emoji": "👑",
    "label": "Król gry!",
    "unlockLevel": 15
  }
] as const;
export function getReactionRewards(level:number) {
 const safeLevel=Number.isFinite(level)?Math.max(1,Math.floor(level)):1;
 return ZAGRAJ_REACTION_REWARDS.map(reward=>({...reward,unlocked:safeLevel>=reward.unlockLevel}));
}
