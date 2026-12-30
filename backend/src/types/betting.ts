export type SportType = 'Fútbol' | 'Básquet' | 'Tenis' | 'Esports';
export type PickType = 'home' | 'draw' | 'away';
export type BetStatus = 'pending' | 'won' | 'lost';

export interface Match {
  id: string;
  sport: SportType;
  league: string;
  homeTeam: string;
  awayTeam: string;
  isLive: boolean;
  minute?: string;
  startTime: string;
  score?: { home: number; away: number };
  odds: {
    home: number;
    draw?: number;
    away: number;
  };
}

export interface BetSelection {
  matchId: string;
  matchLabel: string;
  pick: PickType;
  pickLabel: string;
  odd: number;
}

export interface Bet {
  id: string;
  selections: BetSelection[];
  stake: number;
  totalOdds: number;
  potentialPayout: number;
  status: BetStatus;
  createdAt: string;
}

export interface CreateBetBody {
  stake: number;
  selections: { matchId: string; pick: PickType }[];
}
