# 🏍️ Gasosa — Calculadora & Diagnóstico de Consumo para Motos

Aplicação **Full-Stack** desenvolvida exclusivamente para motocicletas: seleciona o modelo específico via **Tabela FIPE (API v2)**, consulta a média de referência daquela moto e avalia automaticamente se o consumo obtido (`km/L`) está **Excelente**, **Na Média**, **Abaixo do Esperado** ou **Ruim**.

---

## ✨ Funcionalidades

- **Exclusivo para Motos:** integração com o endpoint `/motorcycles` da FIPE API v2 + atalhos de modelos populares no Brasil.
- **Arquitetura Híbrida de Dados:**
  - Catálogo de marcas, modelos, anos e valor FIPE em tempo real com **cache persistente em SQLite**.
  - Base técnica curada de consumo (`km/L`) por modelo (Cidade / Estrada / Misto, Gasolina e Etanol para motos Flex) + fallback por cilindrada (`cc`).
- **Calculadora Completa:**
  - Entrada por **KM rodados** ou **Odômetro (inicial / final)**.
  - Cálculo de `km/L`, diferença percentual em relação à média do modelo, autonomia estimada do tanque (`km`) e custo por km (`R$/km`).
- **Diagnóstico Visual + Dicas:** régua comparativa mostrando onde o resultado ficou dentro da faixa esperada da moto + dicas de manutenção.
- **Histórico Persistente:** salvamento, estatísticas agregadas e remoção de medições no SQLite.

---

## 🏗️ Arquitetura (Frontend + Backend separados)

```text
gasosa/
├── backend/                  # API REST (Node.js 22 + Express + Zod + node:sqlite)
│   ├── src/
│   │   ├── data/             # Base de referência de consumo de motos + tiers por cc
│   │   ├── db/               # Schema SQLite (fipe_cache, fuel_checks)
│   │   ├── routes/           # /api/motorcycles, /api/fuel, /api/history
│   │   └── services/         # fipeService, consumptionService, historyService
│   └── tests/                # Testes unitários e de integração (node --test)
└── frontend/                 # SPA (React 19 + Vite + Tailwind CSS v4 + Lucide)
    └── src/
        ├── api/              # Cliente HTTP (/api proxy via Vite)
        └── components/       # MotoSelector, FuelCalculatorForm, ResultGaugeCard, HistoryPanel
```

---

## 🔌 Endpoints da API REST

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Status da API |
| `GET` | `/api/motorcycles/featured` | Lista motos populares para seleção rápida |
| `GET` | `/api/motorcycles/brands` | Lista marcas de motos na FIPE (com cache SQLite) |
| `GET` | `/api/motorcycles/brands/:brandId/models` | Modelos da marca na FIPE |
| `GET` | `/api/motorcycles/brands/:brandId/models/:modelId/years` | Anos do modelo na FIPE |
| `GET` | `/api/motorcycles/specs` | Ficha de consumo esperada + dados FIPE da moto |
| `POST` | `/api/fuel/evaluate` | Calcula `km/L`, classifica consumo e salva no histórico |
| `GET` | `/api/history` | Lista histórico de medições e estatísticas |
| `DELETE` | `/api/history/:id` | Remove uma medição do histórico |

---

## 🚀 Como rodar localmente

### 1. Instalar dependências
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Iniciar Backend (porta `3001`)
```bash
cd backend
npm run dev
```

### 3. Iniciar Frontend (porta `5173`)
```bash
cd frontend
npm run dev
```

### 4. Rodar testes do Backend
```bash
cd backend
npm test
```

---

## 📱 Gerar APK Android (Capacitor + GitHub Actions)

O frontend conta com **Capacitor** configurado (`frontend/capacitor.config.json` e `frontend/android/`) e motor embarcado para funcionar **de forma autônoma no celular** (calculando `km/L`, mantendo histórico local no aparelho e consultando a FIPE API v2 nativamente via `CapacitorHttp`).

### Como baixar o `.apk` gerado na nuvem:
1. Suba este repositório para o **GitHub** (`main` ou `master`).
2. Abra a aba **Actions** no seu repositório do GitHub.
3. Clique no workflow **Build Gasosa Android APK & CI** (ele roda automaticamente no `push` ou manualmente pelo botão **Run workflow**).
4. Ao finalizar, baixe o artefato **`gasosa-android-apk`** contendo o `app-debug.apk` e instale no seu celular Android.
