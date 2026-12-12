# Where to edit

Quick map of the app for whoever maintains it. Paths are relative to `next-app/src`.

## How the code is laid out

- `app/(app)/<screen>/page.tsx` — one folder per screen (URL = folder name).
  Next to it: `<screen>.constants.ts` (texts, limits, options) and `<screen>.interface.ts` (types).
- `components/features/<screen>/` — pieces used by one screen (modals, cards, steps).
- `components/ui/` — generic pieces (modal base, icons, toast, skeletons).
- `components/layout/` — side menu, top bar, mobile bottom bar.
- `styles/_*.scss` — styles grouped by area, all imported by `app/globals.scss`.
- `lib/` — rules and helpers without screen markup (time math, CPF, API client).
- `data/` — mock data used in preview mode (`NEXT_PUBLIC_MOCK_MODE=1`).

There are no third-party UI, icon, chart or HTTP libraries: the only runtime
dependencies are `next`, `react` and `react-dom`. Icons are inline SVG or PNG
files in `public/icons`, and HTTP calls go through `lib/api.ts` (browser `fetch`).

## Business rules

| Rule | File |
| --- | --- |
| "Entrar no atendimento" unlocks 15 min before | `app/(app)/agendamentos/agendamentos.constants.ts` → `AGENDAMENTOS_UNLOCK_MINUTES` |
| Reschedule/cancel allowed up to 48 h before | same file → `AGENDAMENTOS_MINIMUM_RESCHEDULE_MINUTES`; cancel modal → `components/features/agendamentos/CancelDialog.constants.ts` |
| Only one change (reschedule or cancel) per consultation, then "Entre em contato com o suporte" | `lib/consultationChanges.ts`; limit in `constants/reschedule.constants.ts` → `MAXIMUM_CHANGES_PER_CONSULTATION` |
| Teleconsulta phase 1 (preparation) from 15 min, phase 2 (green button) from 5 min | `components/features/schedule/teleconsulta/teleconsultaConstants.ts` |
| Anamnese 3 steps (symptoms, medication, attachments) and shortcuts | `components/features/atendimento/attendanceFlowConstants.ts` and `attendanceFlowRules.ts` |
| Dependents: relationship options, gender wording (Filho/Filha/Filho (a)), validation messages | `app/(app)/minha-conta/minha-conta.constants.ts` |
| App opens on Início (mobile) / Plantão (desktop) | `app/appEntry.constants.ts` |

## Texts of the modals

| Modal | File |
| --- | --- |
| Cancelar consulta (4 variants: referral/paid × inside/outside 48 h) | `components/features/agendamentos/CancelDialog.constants.ts` |
| Reagendar consulta | `components/features/agendamentos/RescheduleDialog.tsx` and `.constants.ts` |
| Entre em contato com o suporte | `components/features/agendamentos/supportContactMessages.ts` |
| Excluir arquivo | `components/features/atendimento/attendanceFlowConstants.ts` → `DELETE_ATTACHMENT_TEXTS` |

Shared modal sizes (title 20px, text 16px, buttons, 24px corners) live in `components/ui/modalScale.ts`.

## Mobile bottom bar and Início screen

- Items, icons and order: `components/layout/MobileBottomNav.constants.ts`
- Bar shape, curves and the Início diamond: `styles/_mobile-navigation.scss`
- Início screen blocks and quick accesses: `app/(app)/home/page.tsx` and `home.constants.ts`; styles in `styles/_home.scss`
- Bottom bar icons for Clube, Suporte and Início come from Lucide; its license is in `LICENSES/lucide-ISC.txt`.

## Visual lock (approved screens)

`tests/e2e/trava-visual.spec.js` compares every approved screen (mobile and
desktop, the scrolled top curve, the "Importante!" warnings and the desktop side
menu) with the reference images in `tests/e2e/trava-visual.spec.js-snapshots/`.
Any visual change nobody asked for makes it fail. Run it before every delivery:

    npx playwright test tests/e2e/trava-visual.spec.js

Only when the client approves a visual change, refresh the reference images:

    npx playwright test tests/e2e/trava-visual.spec.js --update-snapshots
