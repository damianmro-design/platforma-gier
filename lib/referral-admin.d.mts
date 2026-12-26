export type ReferralAppFlags = { capture: boolean; panel: boolean; hostGate: boolean; serverOnlyRooms: boolean };
export type ReferralPolicy = {
  capture_enabled: boolean;
  rewards_enabled: boolean;
  hosting_gate_enabled: boolean;
  guest_plays: number;
  starter_slots: number;
  open_slugs: string[];
  overflow_tokens: number;
};
export function referralConfigWarnings(app: ReferralAppFlags, policy: ReferralPolicy | null): string[];
