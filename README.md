# Caroline & Joe · Wedding Weekend

A paper pop-up storybook for our wedding weekend in Hudson, NY (December 4–5, 2026).
It answers one question for guests: **where do I need to be, and when?**

- Live **Now / Next** banner (NY time) with each guest's own shuttle pick-ups based on where they're staying
- A 3D miniature Hudson you swipe through, one step of your own weekend at a time
- Friday & Saturday schedules, shuttle boards, and the animated fold-out shuttle map
- Attire, FAQ, forecast, hotels and the registry link

## Develop

```bash
npm install
npm run dev
```

Preview any moment of the weekend with `?now=2026-12-05T11:50` (New York time). Add `?lite` to force the schedule view.

## Deploy

Pushing to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.

Shuttle data: Coxsackie Transport, schedule of October 20, 2026 (ported from `wedding-shuttles`).
