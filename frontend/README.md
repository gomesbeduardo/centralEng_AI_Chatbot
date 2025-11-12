AC Support Frontend (local n8n + Supabase)
----------------------------------------

Quick start:

1. Copy .env.example => .env and set VITE_BACKEND_URL (default http://localhost:8000)
2. Install dependencies:
   npm install
3. Run dev server:
   npm run dev
4. Use the chat tab to send messages to backend and the upload tab to send files.

Notes:
- Frontend sends x-api-key header when VITE_BACKEND_API_KEY is set.
- Ensure backend is running and .env configured.
