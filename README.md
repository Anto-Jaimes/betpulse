# ⚡ BetPulse — Sportsbook Demo (Web & Mobile · Vue 3 + Fastify)

![Vue.js](https://img.shields.io/badge/Vue.js-4FC08D?style=flat&logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-000000?style=flat&logo=fastify&logoColor=white)

> ⚠️ **Educational / Portfolio Demo:** Uses virtual `DEMO` credits only — no real money or gambling transactions.

🇺🇸 **English:** Responsive **Web & Mobile** sports prediction platform built with **Vue 3 + TypeScript + Tailwind CSS** on the frontend and **Fastify + TypeScript** on the backend. Features a 3-column desktop sportsbook layout, mobile bottom navigation bar with slide-up bet slip drawer, live match filters, single & parlay bets, and simulated bet settlement.

🇪🇸 **Español:** Plataforma de apuestas deportivas simuladas adaptable a **Web y Móvil**, construida con **Vue 3 + TypeScript + Tailwind CSS** en el frontend y **Fastify + TypeScript** en el backend. Incluye vista de 3 columnas en escritorio, barra inferior móvil con boleto deslizable, partidos en vivo, apuestas simples o combinadas y simulación de resultados con créditos virtuales.

---

## 🔌 REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/matches` | List matches (`?sport=`, `?live=true`, `?search=`) |
| `GET` | `/api/wallet` | Virtual demo balance & stats |
| `POST` | `/api/wallet/reset` | Reset demo balance to 1000 |
| `GET` | `/api/bets` | List user bets |
| `POST` | `/api/bets` | Place single or combo bet |
| `POST` | `/api/bets/:id/settle` | Simulate bet settlement |

---

## 🚀 Quick Start / Ejecución local

### 1. Backend (Fastify)
```bash
cd backend
npm install
npm run dev
```
API runs at `http://localhost:4002`.

### 2. Frontend (Vue 3)
```bash
cd frontend
npm install
npm run dev
```
App runs at `http://localhost:5174`.
