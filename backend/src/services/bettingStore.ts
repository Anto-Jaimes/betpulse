import crypto from 'node:crypto';
import { Bet, BetSelection, CreateBetBody, Match, SportType } from '../types/betting';

const INITIAL_BALANCE = 1000;

const MATCHES: Match[] = [
  {
    id: 'm-1',
    sport: 'Fútbol',
    league: 'Champions League',
    homeTeam: 'Real Madrid',
    awayTeam: 'Manchester City',
    isLive: true,
    minute: "67'",
    startTime: 'En vivo',
    score: { home: 2, away: 1 },
    odds: { home: 1.72, draw: 3.45, away: 4.10 },
  },
  {
    id: 'm-2',
    sport: 'Fútbol',
    league: 'Copa Libertadores',
    homeTeam: 'Alianza Lima',
    awayTeam: 'River Plate',
    isLive: true,
    minute: "34'",
    startTime: 'En vivo',
    score: { home: 1, away: 1 },
    odds: { home: 3.10, draw: 3.05, away: 2.25 },
  },
  {
    id: 'm-3',
    sport: 'Fútbol',
    league: 'Premier League',
    homeTeam: 'Arsenal',
    awayTeam: 'Liverpool',
    isLive: false,
    startTime: 'Hoy 20:30',
    odds: { home: 2.35, draw: 3.30, away: 2.85 },
  },
  {
    id: 'm-4',
    sport: 'Básquet',
    league: 'NBA',
    homeTeam: 'LA Lakers',
    awayTeam: 'Boston Celtics',
    isLive: true,
    minute: 'Q3 05:12',
    startTime: 'En vivo',
    score: { home: 78, away: 81 },
    odds: { home: 2.15, away: 1.70 },
  },
  {
    id: 'm-5',
    sport: 'Tenis',
    league: 'ATP Masters 1000',
    homeTeam: 'C. Alcaraz',
    awayTeam: 'J. Sinner',
    isLive: false,
    startTime: 'Hoy 21:00',
    odds: { home: 1.85, away: 1.95 },
  },
  {
    id: 'm-6',
    sport: 'Esports',
    league: 'Valorant Champions',
    homeTeam: 'Sentinels',
    awayTeam: 'Fnatic',
    isLive: true,
    minute: 'Mapa 2',
    startTime: 'En vivo',
    score: { home: 10, away: 8 },
    odds: { home: 1.62, away: 2.28 },
  },
];

let balance = INITIAL_BALANCE;
let bets: Bet[] = [];

interface WalletSummary {
  balance: number;
  currency: string;
  totalBets: number;
  pendingBets: number;
  wonBets: number;
}

export const bettingStore = {
  getMatches(filters?: { sport?: string; liveOnly?: boolean; search?: string }): Match[] {
    let list = [...MATCHES];

    if (filters?.sport && filters.sport !== 'Todos') {
      list = list.filter((m) => m.sport.toLowerCase() === filters.sport!.toLowerCase());
    }

    if (filters?.liveOnly) {
      list = list.filter((m) => m.isLive);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.homeTeam.toLowerCase().includes(q) ||
          m.awayTeam.toLowerCase().includes(q) ||
          m.league.toLowerCase().includes(q)
      );
    }

    return list;
  },

  getSports(): SportType[] {
    return ['Fútbol', 'Básquet', 'Tenis', 'Esports'];
  },

  getWallet() {
    const wonBets = bets.filter((b) => b.status === 'won').length;
    const pendingBets = bets.filter((b) => b.status === 'pending').length;
    return {
      balance: Number(balance.toFixed(2)),
      currency: 'DEMO',
      totalBets: bets.length,
      pendingBets,
      wonBets,
    };
  },

  resetWallet() {
    balance = INITIAL_BALANCE;
    return this.getWallet();
  },

  getBets(): Bet[] {
    return bets;
  },

  placeBet(body: CreateBetBody): { bet: Bet; wallet: WalletSummary } {
    if (!body || typeof body.stake !== 'number' || body.stake <= 0) {
      throw new Error('El monto de apuesta debe ser mayor a 0');
    }
    if (body.stake > balance) {
      throw new Error('Saldo demo insuficiente');
    }
    if (!Array.isArray(body.selections) || body.selections.length === 0) {
      throw new Error('Debes seleccionar al menos una cuota');
    }

    const selections: BetSelection[] = [];
    let totalOdds = 1;

    for (const sel of body.selections) {
      const match = MATCHES.find((m) => m.id === sel.matchId);
      if (!match) throw new Error(`Partido no encontrado: ${sel.matchId}`);

      const odd =
        sel.pick === 'home'
          ? match.odds.home
          : sel.pick === 'away'
            ? match.odds.away
            : match.odds.draw;

      if (!odd) throw new Error(`Cuota no disponible para ${match.homeTeam} vs ${match.awayTeam}`);

      const pickLabel =
        sel.pick === 'home'
          ? match.homeTeam
          : sel.pick === 'away'
            ? match.awayTeam
            : 'Empate';

      totalOdds *= odd;
      selections.push({
        matchId: match.id,
        matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
        pick: sel.pick,
        pickLabel,
        odd,
      });
    }

    totalOdds = Number(totalOdds.toFixed(2));
    const potentialPayout = Number((body.stake * totalOdds).toFixed(2));

    balance = Number((balance - body.stake).toFixed(2));

    const bet: Bet = {
      id: `BET-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      selections,
      stake: Number(body.stake.toFixed(2)),
      totalOdds,
      potentialPayout,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    bets.unshift(bet);
    return { bet, wallet: this.getWallet() };
  },

  settleBet(id: string, forceResult?: 'won' | 'lost') {
    const bet = bets.find((b) => b.id === id);
    if (!bet) throw new Error('Apuesta no encontrada');
    if (bet.status !== 'pending') throw new Error('La apuesta ya fue liquidada');

    const result: 'won' | 'lost' = forceResult ?? (Math.random() >= 0.45 ? 'won' : 'lost');
    bet.status = result;

    if (result === 'won') {
      balance = Number((balance + bet.potentialPayout).toFixed(2));
    }

    return { bet, wallet: this.getWallet() };
  },
};
