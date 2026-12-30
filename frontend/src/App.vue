<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  Flame,
  History,
  Radio,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
  Trophy,
  Wallet,
  X,
} from 'lucide-vue-next';

type PickType = 'home' | 'draw' | 'away';

interface Match {
  id: string;
  sport: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  isLive: boolean;
  minute?: string;
  startTime: string;
  score?: { home: number; away: number };
  odds: { home: number; draw?: number; away: number };
}

interface SlipItem {
  matchId: string;
  matchLabel: string;
  pick: PickType;
  pickLabel: string;
  odd: number;
}

interface Bet {
  id: string;
  selections: SlipItem[];
  stake: number;
  totalOdds: number;
  potentialPayout: number;
  status: 'pending' | 'won' | 'lost';
  createdAt: string;
}

interface WalletInfo {
  balance: number;
  currency: string;
  totalBets: number;
  pendingBets: number;
  wonBets: number;
}

const matches = ref<Match[]>([]);
const sports = ref<string[]>(['Todos', 'Fútbol', 'Básquet', 'Tenis', 'Esports']);
const selectedSport = ref('Todos');
const liveOnly = ref(false);
const search = ref('');

const wallet = ref<WalletInfo>({
  balance: 1000,
  currency: 'DEMO',
  totalBets: 0,
  pendingBets: 0,
  wonBets: 0,
});
const bets = ref<Bet[]>([]);
const slip = ref<SlipItem[]>([]);
const stake = ref<number>(25);

const activeMobileTab = ref<'matches' | 'live' | 'bets'>('matches');
const mobileSlipOpen = ref(false);
const rightTab = ref<'slip' | 'history'>('slip');
const message = ref<string | null>(null);
const loading = ref(true);

const totalOdds = computed(() => {
  if (slip.value.length === 0) return 0;
  return Number(slip.value.reduce((acc, s) => acc * s.odd, 1).toFixed(2));
});

const potentialPayout = computed(() =>
  Number(((stake.value || 0) * totalOdds.value).toFixed(2))
);

async function loadData() {
  try {
    const qs = new URLSearchParams();
    if (selectedSport.value !== 'Todos') qs.set('sport', selectedSport.value);
    if (liveOnly.value) qs.set('live', 'true');
    if (search.value.trim()) qs.set('search', search.value.trim());

    const [mRes, wRes, bRes] = await Promise.all([
      fetch(`/api/matches${qs.toString() ? `?${qs.toString()}` : ''}`).then((r) => r.json()),
      fetch('/api/wallet').then((r) => r.json()),
      fetch('/api/bets').then((r) => r.json()),
    ]);

    matches.value = mRes.data || [];
    if (mRes.sports) sports.value = ['Todos', ...mRes.sports];
    if (wRes.data) wallet.value = wRes.data;
    bets.value = bRes.data || [];
  } finally {
    loading.value = false;
  }
}

watch([selectedSport, liveOnly, search], () => {
  void loadData();
});

onMounted(() => {
  void loadData();
});

function isSelected(matchId: string, pick: PickType): boolean {
  return slip.value.some((s) => s.matchId === matchId && s.pick === pick);
}

function togglePick(match: Match, pick: PickType) {
  const odd =
    pick === 'home' ? match.odds.home : pick === 'away' ? match.odds.away : match.odds.draw;
  if (!odd) return;

  const existingIndex = slip.value.findIndex((s) => s.matchId === match.id);
  if (existingIndex !== -1 && slip.value[existingIndex].pick === pick) {
    slip.value.splice(existingIndex, 1);
    return;
  }

  const pickLabel =
    pick === 'home' ? match.homeTeam : pick === 'away' ? match.awayTeam : 'Empate';
  const item: SlipItem = {
    matchId: match.id,
    matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
    pick,
    pickLabel,
    odd,
  };

  if (existingIndex !== -1) {
    slip.value[existingIndex] = item;
  } else {
    slip.value.push(item);
  }
}

async function placeBet() {
  if (slip.value.length === 0) return;
  message.value = null;
  const res = await fetch('/api/bets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stake: Number(stake.value),
      selections: slip.value.map((s) => ({ matchId: s.matchId, pick: s.pick })),
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    message.value = json.error || 'Error al apostar';
    return;
  }
  slip.value = [];
  mobileSlipOpen.value = false;
  rightTab.value = 'history';
  message.value = `¡Apuesta ${json.data.id} registrada!`;
  await loadData();
}

async function settleBet(betId: string) {
  await fetch(`/api/bets/${betId}/settle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  await loadData();
}

async function resetWallet() {
  await fetch('/api/wallet/reset', { method: 'POST' });
  await loadData();
}

function switchMobileTab(tab: 'matches' | 'live' | 'bets') {
  activeMobileTab.value = tab;
  liveOnly.value = tab === 'live';
}
</script>

<template>
  <div class="min-h-screen bg-slate-950 pb-20 text-slate-100 lg:pb-0">
    <!-- Top Header (Web & Mobile) -->
    <header class="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-900/90 backdrop-blur">
      <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div class="flex items-center gap-2.5">
          <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Flame class="h-5 w-5" />
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-lg font-bold tracking-tight text-white">BetPulse</h1>
              <span class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                DEMO
              </span>
            </div>
            <p class="hidden text-[11px] text-slate-400 sm:block">
              Vue 3 + Fastify · Créditos virtuales (Web &amp; Móvil)
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <div class="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5">
            <Wallet class="h-4 w-4 text-emerald-400" />
            <span class="text-sm font-bold text-white">{{ wallet.balance.toFixed(2) }}</span>
            <span class="text-[10px] font-semibold text-emerald-400">DEMO</span>
          </div>
          <button
            @click="resetWallet"
            title="Recargar saldo demo a 1000"
            class="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 transition hover:border-emerald-500/50 hover:text-white"
          >
            <RefreshCw class="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main 3-Column Web / 1-Column Mobile Layout -->
    <div class="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
      <!-- Left Sidebar (Desktop Sports Navigation) -->
      <aside class="hidden lg:col-span-2 lg:block">
        <div class="sticky top-20 space-y-4">
          <div class="rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
            <p class="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Deportes
            </p>
            <div class="space-y-1">
              <button
                v-for="sport in sports"
                :key="sport"
                @click="selectedSport = sport"
                :class="[
                  'flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition',
                  selectedSport === sport
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-white',
                ]"
              >
                <span>{{ sport }}</span>
              </button>
            </div>
          </div>

          <div class="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400">
            <p class="font-semibold text-white">Resumen Demo</p>
            <div class="mt-2 space-y-1.5">
              <div class="flex justify-between">
                <span>Apuestas totales</span>
                <span class="font-semibold text-white">{{ wallet.totalBets }}</span>
              </div>
              <div class="flex justify-between">
                <span>Pendientes</span>
                <span class="font-semibold text-amber-400">{{ wallet.pendingBets }}</span>
              </div>
              <div class="flex justify-between">
                <span>Ganadas</span>
                <span class="font-semibold text-emerald-400">{{ wallet.wonBets }}</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- Center Content (Matches or Mobile History) -->
      <main class="lg:col-span-6">
        <!-- Mobile Sport Chips -->
        <div v-if="activeMobileTab !== 'bets'" class="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          <button
            v-for="sport in sports"
            :key="sport"
            @click="selectedSport = sport"
            :class="[
              'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
              selectedSport === sport
                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-800 bg-slate-900 text-slate-400',
            ]"
          >
            {{ sport }}
          </button>
        </div>

        <!-- Search & Live Toggle -->
        <div v-if="activeMobileTab !== 'bets'" class="mb-4 flex items-center gap-2.5">
          <div class="relative flex-1">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              v-model="search"
              type="text"
              placeholder="Buscar equipo o liga..."
              class="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
            />
          </div>
          <button
            @click="liveOnly = !liveOnly"
            :class="[
              'hidden items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:inline-flex',
              liveOnly
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white',
            ]"
          >
            <Radio class="h-3.5 w-3.5" />
            En Vivo
          </button>
        </div>

        <!-- Feedback Banner -->
        <div
          v-if="message"
          class="mb-4 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-300"
        >
          <span>{{ message }}</span>
          <button @click="message = null"><X class="h-4 w-4" /></button>
        </div>

        <!-- Mobile-only Bets History View -->
        <div v-if="activeMobileTab === 'bets'" class="space-y-3 lg:hidden">
          <h2 class="text-base font-semibold text-white">Mis Apuestas</h2>
          <div v-if="bets.length === 0" class="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
            Aún no realizaste apuestas demo.
          </div>
          <div
            v-for="bet in bets"
            :key="bet.id"
            class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
          >
            <div class="mb-2 flex items-center justify-between">
              <span class="text-xs font-bold text-slate-300">{{ bet.id }}</span>
              <span
                :class="[
                  'rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase',
                  bet.status === 'won'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : bet.status === 'lost'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300',
                ]"
              >
                {{ bet.status }}
              </span>
            </div>
            <div v-for="s in bet.selections" :key="s.matchId" class="text-xs text-slate-300">
              • {{ s.pickLabel }} ({{ s.odd }}) — <span class="text-slate-500">{{ s.matchLabel }}</span>
            </div>
            <div class="mt-3 flex items-center justify-between border-t border-slate-800 pt-2 text-xs">
              <span class="text-slate-400">Apostado: <strong class="text-white">{{ bet.stake }}</strong></span>
              <span class="text-emerald-400">Pago: <strong>{{ bet.potentialPayout }}</strong></span>
            </div>
            <button
              v-if="bet.status === 'pending'"
              @click="settleBet(bet.id)"
              class="mt-3 w-full rounded-xl bg-slate-800 py-2 text-xs font-semibold text-white hover:bg-slate-700"
            >
              Simular resultado
            </button>
          </div>
        </div>

        <!-- Matches List -->
        <div v-else class="space-y-3">
          <div v-if="loading" class="py-16 text-center text-sm text-slate-400">
            Cargando partidos y cuotas...
          </div>

          <article
            v-for="match in matches"
            :key="match.id"
            class="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-slate-700"
          >
            <div class="mb-3 flex items-center justify-between text-xs">
              <span class="font-medium text-slate-400">
                {{ match.sport }} · {{ match.league }}
              </span>
              <span
                v-if="match.isLive"
                class="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300"
              >
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                EN VIVO · {{ match.minute }}
              </span>
              <span v-else class="text-slate-500">{{ match.startTime }}</span>
            </div>

            <div class="mb-4 flex items-center justify-between gap-2">
              <div class="space-y-1">
                <p class="text-sm font-semibold text-white sm:text-base">{{ match.homeTeam }}</p>
                <p class="text-sm font-semibold text-white sm:text-base">{{ match.awayTeam }}</p>
              </div>
              <div v-if="match.score" class="space-y-1 text-right font-mono text-base font-bold text-emerald-400">
                <p>{{ match.score.home }}</p>
                <p>{{ match.score.away }}</p>
              </div>
            </div>

            <!-- Odds Buttons -->
            <div :class="['grid gap-2', match.odds.draw ? 'grid-cols-3' : 'grid-cols-2']">
              <button
                @click="togglePick(match, 'home')"
                :class="[
                  'flex flex-col items-center rounded-xl border py-2.5 transition',
                  isSelected(match.id, 'home')
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-emerald-500/40',
                ]"
              >
                <span class="text-[11px] text-slate-400">1 (Local)</span>
                <span class="text-sm font-bold">{{ match.odds.home.toFixed(2) }}</span>
              </button>

              <button
                v-if="match.odds.draw"
                @click="togglePick(match, 'draw')"
                :class="[
                  'flex flex-col items-center rounded-xl border py-2.5 transition',
                  isSelected(match.id, 'draw')
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-emerald-500/40',
                ]"
              >
                <span class="text-[11px] text-slate-400">X (Empate)</span>
                <span class="text-sm font-bold">{{ match.odds.draw.toFixed(2) }}</span>
              </button>

              <button
                @click="togglePick(match, 'away')"
                :class="[
                  'flex flex-col items-center rounded-xl border py-2.5 transition',
                  isSelected(match.id, 'away')
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-emerald-500/40',
                ]"
              >
                <span class="text-[11px] text-slate-400">2 (Visita)</span>
                <span class="text-sm font-bold">{{ match.odds.away.toFixed(2) }}</span>
              </button>
            </div>
          </article>
        </div>
      </main>

      <!-- Right Sidebar (Desktop Bet Slip & History) -->
      <aside class="hidden lg:col-span-4 lg:block">
        <div class="sticky top-20 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div class="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1">
            <button
              @click="rightTab = 'slip'"
              :class="[
                'rounded-lg py-2 text-xs font-semibold transition',
                rightTab === 'slip' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white',
              ]"
            >
              Boleto ({{ slip.length }})
            </button>
            <button
              @click="rightTab = 'history'"
              :class="[
                'rounded-lg py-2 text-xs font-semibold transition',
                rightTab === 'history' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white',
              ]"
            >
              Mis Apuestas ({{ bets.length }})
            </button>
          </div>

          <!-- Bet Slip -->
          <div v-if="rightTab === 'slip'">
            <div v-if="slip.length === 0" class="py-10 text-center text-xs text-slate-500">
              Haz clic en cualquier cuota para armar tu apuesta simple o combinada.
            </div>
            <div v-else class="space-y-3">
              <div
                v-for="item in slip"
                :key="item.matchId"
                class="flex items-start justify-between rounded-xl border border-slate-800 bg-slate-950/80 p-3"
              >
                <div>
                  <p class="text-xs font-semibold text-white">{{ item.pickLabel }}</p>
                  <p class="text-[11px] text-slate-400">{{ item.matchLabel }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    {{ item.odd.toFixed(2) }}
                  </span>
                  <button
                    @click="slip = slip.filter((s) => s.matchId !== item.matchId)"
                    class="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div class="space-y-2 border-t border-slate-800 pt-3">
                <label class="block text-xs text-slate-400">Monto (Créditos DEMO)</label>
                <input
                  v-model.number="stake"
                  type="number"
                  min="1"
                  class="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-500"
                />
                <div class="flex justify-between text-xs text-slate-400">
                  <span>Cuota total</span>
                  <span class="font-bold text-white">{{ totalOdds }}x</span>
                </div>
                <div class="flex justify-between text-sm font-bold text-emerald-400">
                  <span>Ganancia potencial</span>
                  <span>{{ potentialPayout.toFixed(2) }} DEMO</span>
                </div>
                <button
                  @click="placeBet"
                  class="mt-2 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                >
                  Confirmar apuesta demo
                </button>
              </div>
            </div>
          </div>

          <!-- Desktop History -->
          <div v-else class="max-h-[480px] space-y-3 overflow-y-auto pr-1">
            <div v-if="bets.length === 0" class="py-10 text-center text-xs text-slate-500">
              Aún no tienes apuestas registradas.
            </div>
            <div
              v-for="bet in bets"
              :key="bet.id"
              class="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs"
            >
              <div class="mb-1.5 flex items-center justify-between">
                <span class="font-bold text-slate-300">{{ bet.id }}</span>
                <span
                  :class="[
                    'rounded-md px-2 py-0.5 text-[10px] font-bold uppercase',
                    bet.status === 'won'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : bet.status === 'lost'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300',
                  ]"
                >
                  {{ bet.status }}
                </span>
              </div>
              <div v-for="s in bet.selections" :key="s.matchId" class="text-slate-300">
                • {{ s.pickLabel }} ({{ s.odd }})
              </div>
              <div class="mt-2 flex justify-between text-slate-400">
                <span>Monto: {{ bet.stake }}</span>
                <span class="font-semibold text-emerald-400">Pago: {{ bet.potentialPayout }}</span>
              </div>
              <button
                v-if="bet.status === 'pending'"
                @click="settleBet(bet.id)"
                class="mt-2.5 w-full rounded-lg bg-slate-800 py-1.5 font-semibold text-white hover:bg-slate-700"
              >
                Simular resultado
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Mobile Bottom Navigation Bar -->
    <nav class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-900/95 backdrop-blur lg:hidden">
      <div class="grid grid-cols-4 py-2 text-[11px] font-medium">
        <button
          @click="switchMobileTab('matches')"
          :class="['flex flex-col items-center gap-1', activeMobileTab === 'matches' ? 'text-emerald-400' : 'text-slate-400']"
        >
          <Trophy class="h-5 w-5" />
          Partidos
        </button>
        <button
          @click="switchMobileTab('live')"
          :class="['flex flex-col items-center gap-1', activeMobileTab === 'live' ? 'text-rose-400' : 'text-slate-400']"
        >
          <Radio class="h-5 w-5" />
          En Vivo
        </button>
        <button
          @click="mobileSlipOpen = true"
          class="relative flex flex-col items-center gap-1 text-emerald-300"
        >
          <Ticket class="h-5 w-5" />
          Boleto
          <span
            v-if="slip.length > 0"
            class="absolute right-5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950"
          >
            {{ slip.length }}
          </span>
        </button>
        <button
          @click="switchMobileTab('bets')"
          :class="['flex flex-col items-center gap-1', activeMobileTab === 'bets' ? 'text-emerald-400' : 'text-slate-400']"
        >
          <History class="h-5 w-5" />
          Apuestas
        </button>
      </div>
    </nav>

    <!-- Mobile Slide-up Bet Slip Drawer -->
    <div
      v-if="mobileSlipOpen"
      class="fixed inset-0 z-50 flex items-end bg-black/75 backdrop-blur-sm lg:hidden"
    >
      <div class="w-full rounded-t-3xl border-t border-slate-800 bg-slate-900 p-5">
        <div class="mb-4 flex items-center justify-between">
          <h3 class="text-base font-bold text-white">Boleto de Apuesta ({{ slip.length }})</h3>
          <button @click="mobileSlipOpen = false" class="rounded-lg p-1 text-slate-400">
            <X class="h-5 w-5" />
          </button>
        </div>

        <div v-if="slip.length === 0" class="py-8 text-center text-sm text-slate-400">
          Selecciona una o más cuotas en los partidos.
        </div>
        <div v-else class="space-y-3">
          <div class="max-h-48 space-y-2 overflow-y-auto">
            <div
              v-for="item in slip"
              :key="item.matchId"
              class="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
            >
              <div>
                <p class="font-semibold text-white">{{ item.pickLabel }}</p>
                <p class="text-slate-400">{{ item.matchLabel }}</p>
              </div>
              <span class="font-bold text-emerald-400">{{ item.odd.toFixed(2) }}</span>
            </div>
          </div>

          <input
            v-model.number="stake"
            type="number"
            min="1"
            class="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white"
            placeholder="Monto DEMO"
          />

          <div class="flex justify-between text-sm font-bold text-emerald-400">
            <span>Cuota {{ totalOdds }}x · Pago potencial</span>
            <span>{{ potentialPayout.toFixed(2) }} DEMO</span>
          </div>

          <button
            @click="placeBet"
            class="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950"
          >
            Confirmar apuesta demo
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
