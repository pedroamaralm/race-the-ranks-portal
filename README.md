# Portal Avançado — Race The Ranks

Portal pessoal (PT-BR) para acompanhar a ladder **Avançado** do [Race The Ranks Brasil](https://br.racetoranks.com/), com foco em um Riot ID, linha de corte do dia e countdown até o próximo corte (19:00 America/Sao_Paulo).

## Focus (Riot nick)

Default: **`SoloQ Tsu Vrau#br1`**

```bash
# .env.local
FOCUS_RIOT_NAME=SoloQ Tsu Vrau#br1
NEXT_PUBLIC_FOCUS_RIOT_NAME=SoloQ Tsu Vrau#br1
```

Também dá para trocar pelo campo “Focar” na UI (`GameName#TAG`).

## Dev

```bash
npm install
npm run dev
```

Abra [http://127.0.0.1:3000](http://127.0.0.1:3000).

## API

O site oficial bloqueia CORS fora de `br.racetoranks.com`. O portal usa:

- `GET /api/ladder?focus=...` — proxy + agregação de `https://api.racetoranks.com`
- Header upstream: `X-Region: br`

Notas detalhadas: store do projeto `internal/portal-ladder-api-notes.md`.

## Corte

`cutHit = floor(N * cutPercent / 100)` — alinhado ao `nextCutHit` da API oficial.
