# Decision log

| Date | Decision | Reason (one line) |
|------|----------|-------------------|
| 2026-12-02 | Name: Novelist | Matches the owner's repository |
| 2026-12-02 | Personal tool first; no accounts, no payments | Owner wants to run own models; removes backend work and cost |
| 2026-12-02 | Stack: React + TypeScript + Vite + Tailwind PWA, no server, chats in IndexedDB | Deliberate change from the playbook default (Next.js + Supabase): no accounts or shared data means a server and database add cost and upkeep for no benefit; add Supabase later only for sync |
| 2026-12-02 | Hosting: static, Vercel or Netlify free plan | Personal non-commercial use; move to a paid plan if it becomes a product |
| 2026-12-02 | Android route: installable PWA now; Trusted Web Activity later if wanted | Works fully in a browser; Play policy risk for unfiltered AI content |
| 2026-12-02 | Connect by a link the notebook prints ("Open in Novelist"), no relay server | One tap, no backend; relay can be added later |
| 2026-12-02 | Use KoboldCpp native streaming API; OpenAI-compatible API as fallback | Gives direct control of Min-P, DRY and other samplers |
| 2026-12-02 | Chat formats set per model: Llama 3 (Lumimaid, Stheno), Gemma (Gemma 3), ChatML (Dolphin 2.9.4) | Correct format per model card; to verify at build time |
| 2026-12-02 | Tune lab and Hugging Face model library held for after v1 | Owner will decide what the app writes first |
