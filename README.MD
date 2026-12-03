# Contas da Casa

Front-end (React + Vite + TypeScript + Tailwind v4 + PWA) de um sistema de gestão das contas
da casa. Nesta etapa usa dados mockados; o back-end (C# + EF + PostgreSQL) virá depois.

## Rodar

```bash
npm install
npm run dev        # desenvolvimento: http://localhost:5173 (vitrine em /vitrine)
npm test           # testes das funções de src/lib (Vitest)
npm run typecheck  # checagem de tipos
npm run build      # build de produção em dist/ (gera o service worker)
npm run preview    # serve o build, para testar o PWA e o modo offline
npm run icons      # regera os PNGs do PWA a partir de public/icon.svg
```

## Estrutura

- `src/pages` — uma pasta por tela
- `src/components/ui` — peças genéricas (Button, Card, Input, Switch…)
- `src/components/layout` — BottomNav, TopBar, layouts
- `src/lib` — cálculos e formatação (funções puras, com testes)
- `src/services` — camada de dados (mock hoje, API amanhã)
- `src/types` — modelo de dados
