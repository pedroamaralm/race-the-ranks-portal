export type LadderType = "beginner" | "casual" | "advanced" | "pro";

export type PlayerZone = "safe" | "danger" | "eliminated";

export interface LadderPlayer {
  position: number;
  nick: string;
  tag: string;
  level: number;
  profileIconUrl: string;
  tier: string;
  rank: string | null;
  leaguePoints: number;
  rating: number;
  wins: number;
  top4s: number;
  games: number;
  lives: number;
  eliminatedAt: string | null;
  ladderType: LadderType;
  zone: PlayerZone;
}

export interface LadderPage {
  data: LadderPlayer[];
  total: number;
  totalPages: number;
  page: number;
}

export interface LadderSummaryEntry {
  ladderType: LadderType;
  alive: number;
  nextCutHit: number;
}

export interface LadderSummary {
  setStartedAt: string;
  cutEnabled: boolean;
  cutsDone: number;
  cutsTotal: number;
  nextCutDay: number;
  nextCutPercent: number;
  day: number;
  nextCutAt: string | null;
  ladders: LadderSummaryEntry[];
  cuts: unknown[];
}

export interface PortalPayload {
  summary: LadderSummary;
  players: LadderPlayer[];
  cut: CutInfo;
  focus: FocusInfo;
  fetchedAt: string;
  focusQuery: string;
}

export interface CutInfo {
  competitionDay: number;
  calendarDate: string;
  cutPercent: number;
  safePercent: number;
  alive: number;
  cutHit: number;
  safeCount: number;
  cutLinePosition: number;
  formula: string;
  cutEnabled: boolean;
  nextCutAtIso: string | null;
  nextCutLabel: string;
}

export interface FocusInfo {
  riotId: string;
  found: boolean;
  player: LadderPlayer | null;
  marginVsCut: number | null;
  status: "safe" | "danger" | "eliminated" | "not_found" | "warmup";
}
