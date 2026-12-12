@AGENTS.md

## Secrets: do not read env files
- Never read, open, print, grep or cat `.env`, `.env.local` or any other `.env*` file (except `.env.example`). They hold the Supabase service-role key and other secrets.
- Do not run commands that dump environment variables (`env`, `printenv`, `Get-ChildItem Env:`, `echo $SUPABASE_SERVICE_ROLE_KEY`, …).
- To know which variables exist, read `.env.example`. If you need to know whether a key is set, ask the user.
