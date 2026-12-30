import Fastify from 'fastify';
import cors from '@fastify/cors';
import { bettingStore } from './services/bettingStore';
import { CreateBetBody } from './types/betting';

const app = Fastify({ logger: false });
const PORT = Number(process.env.PORT) || 4002;

async function start() {
  await app.register(cors, { origin: true });

  app.get('/api/health', async () => ({
    status: 'ok',
    service: 'betpulse-fastify-backend',
    timestamp: new Date().toISOString(),
  }));

  app.get('/api/wallet', async () => ({
    data: bettingStore.getWallet(),
  }));

  app.post('/api/wallet/reset', async () => ({
    data: bettingStore.resetWallet(),
  }));

  app.get<{ Querystring: { sport?: string; live?: string; search?: string } }>(
    '/api/matches',
    async (req) => {
      const { sport, live, search } = req.query;
      const matches = bettingStore.getMatches({
        sport,
        liveOnly: live === 'true',
        search,
      });
      return {
        data: matches,
        sports: bettingStore.getSports(),
        count: matches.length,
      };
    }
  );

  app.get('/api/bets', async () => ({
    data: bettingStore.getBets(),
  }));

  app.post<{ Body: CreateBetBody }>('/api/bets', async (req, reply) => {
    try {
      const result = bettingStore.placeBet(req.body);
      return reply.code(201).send({ data: result.bet, wallet: result.wallet });
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : 'No se pudo registrar la apuesta',
      });
    }
  });

  app.post<{ Params: { id: string }; Body: { result?: 'won' | 'lost' } }>(
    '/api/bets/:id/settle',
    async (req, reply) => {
      try {
        const settled = bettingStore.settleBet(req.params.id, req.body?.result);
        return reply.send({ data: settled.bet, wallet: settled.wallet });
      } catch (err) {
        return reply.code(400).send({
          error: err instanceof Error ? err.message : 'No se pudo liquidar la apuesta',
        });
      }
    }
  );

  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`BetPulse Fastify API running on http://localhost:${PORT}`);
}

void start();
