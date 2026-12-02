# Decision log

| Date | Decision | Reason (one line) |
|------|----------|-------------------|
| 2026-12-02 | Name: Offline Writer (repo stays Novelist) | Owner's choice; similar names exist in stores, see docs/brand.md |
| 2026-12-02 | Owner plus a few friends, free; no accounts, no payments | Owner answer 1B; each person uses their own Colab and models, so nothing shared to host |
| 2026-12-02 | Stack: React + TypeScript + Vite + Tailwind PWA, no server, chats in IndexedDB | Deliberate change from the playbook default (Next.js + Supabase): no accounts or shared data means a server and database add cost and upkeep for no benefit; add Supabase later only for sync |
| 2026-12-02 | Hosting: static, Vercel or Netlify free plan | Personal non-commercial use; move to a paid plan if it becomes a product |
| 2026-12-02 | Android route: installable PWA now; Trusted Web Activity later if wanted | Works fully in a browser; Play policy risk for unfiltered AI content |
| 2026-12-02 | Connect by a link the notebook prints ("Open in Novelist"), no relay server | One tap, no backend; relay can be added later |
| 2026-12-02 | Use KoboldCpp native streaming API; OpenAI-compatible API as fallback | Gives direct control of Min-P, DRY and other samplers |
| 2026-12-02 | Chat formats set per model: Llama 3 (Lumimaid, Stheno), Gemma (Gemma 3), ChatML (Dolphin 2.9.4) | Correct format per model card; to verify at build time |
| 2026-12-02 | Tune lab and Hugging Face model library held for after v1 | Owner will decide what the app writes first |
| 2026-12-02 | Notebook offers two model sources: Google Drive or a Hugging Face .gguf link | Friends will not have the owner's Drive files; Colab downloads on Google's side so no mobile data is used |
| 2026-12-02 | Design: dark first, "blue pencil" accent, Literata + Hanken Grotesk + JetBrains Mono, bottom tabs on phone, sidebar on desktop | Reading-first writing app; contrast checked to WCAG AA |
| 2026-12-02 | "Humaniser" (British spelling) for the built-in prompt | Owner writes "humanising" |
