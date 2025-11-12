AC Support Backend (local n8n + Supabase)
---------------------------------------

Quick start (local):

1. Copy .env.example to .env and fill in:
   - OPENAI_API_KEY (your OpenAI key)
   - SUPABASE_URL and SUPABASE_KEY (service_role)
   - BACKEND_API_KEY (a random key used by frontend and n8n)

2. Install dependencies:
   pip install -r requirements.txt

3. Run locally:
   uvicorn main:app --reload

4. API endpoints:
   POST /api/chat       (headers: x-api-key) body: {"userId":"...","message":"..."}
   POST /upload         (multipart) headers: x-api-key
   GET  /logs           (headers: x-api-key)
   GET  /health

5. n8n integration:
   - By default the backend will POST logs to N8N_WEBHOOK_URL.
   - Run n8n locally (see instructions in frontend README). Configure a webhook node at /webhook/chatlog to receive logs.

Security notes:
- Use SUPABASE service_role key only in backend.
- Do not commit .env with real keys.
