import os
import re
from fastapi import FastAPI, File, UploadFile, HTTPException, Header, Request, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
import requests
import uuid
from supabase import create_client, Client
from openai import OpenAI
from dotenv import load_dotenv

# Load env
load_dotenv()

# --- Configurações de ambiente ---
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "uploads")

BACKEND_API_KEY = os.getenv("BACKEND_API_KEY", "change_me")
N8N_WEBHOOK_URL = os.getenv("N8N_WEBHOOK_URL", "http://localhost:5678/webhook-test/chatlog")

# --- Inicialização de clientes ---
client = None
if OPENAI_API_KEY:
    client = OpenAI(api_key=OPENAI_API_KEY)

supabase: Client | None = None
if SUPABASE_URL and SUPABASE_KEY:
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# --- Configuração do app FastAPI ---
app = FastAPI(title="AC Support Backend (local n8n + Supabase)")

origins = [os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Schemas ---
class ChatRequest(BaseModel):
    userId: str
    message: str


# --- Utilitários ---
def verify_api_key(x_api_key: str):
    if not x_api_key or x_api_key != BACKEND_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid x-api-key header")


def send_log_to_n8n(payload: dict):
    try:
        requests.post(N8N_WEBHOOK_URL, json=payload, timeout=5)
    except Exception as e:
        print("⚠️ Warning: failed to send log to n8n:", e)


# --- Rotas ---
@app.get("/health")
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}


@app.post("/api/chat")
async def chat(req: ChatRequest, x_api_key: str = Header(None)):
    verify_api_key(x_api_key)
    user_id = req.userId
    message = req.message

    if not client:
        reply = "⚠️ OpenAI key not configured. Echo: " + message
    else:
        try:
            completion = client.chat.completions.create(
                model=OPENAI_MODEL,
                messages=[{"role": "user", "content": message}],
                temperature=0.3,
                max_tokens=500
            )
            reply = completion.choices[0].message.content.strip()
        except Exception as e:
            reply = f"Error calling OpenAI: {e}"

    # Salva log no Supabase
    log_record = {
        "user_id": user_id,
        "message": message,
        "response": reply,
        "timestamp": datetime.utcnow().isoformat()
    }

    if supabase:
        try:
            supabase.table("logs").insert(log_record).execute()
        except Exception as e:
            print("⚠️ Supabase log failed:", e)

    send_log_to_n8n({"type": "chat", "user_id": user_id, "message": message, "response": reply})
    return {"reply": reply}


@app.post("/upload")
async def upload(
    file: UploadFile = File(...),
    model: str = Form(None),
    uploader: str = Form(None),
    x_api_key: str = Header(None)
):
    verify_api_key(x_api_key)

    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase client not configured")

    contents = await file.read()
    safe_filename = re.sub(r"[^a-zA-Z0-9_.-]", "_", file.filename)
    key = f"{uuid.uuid4().hex}_{safe_filename}"

    try:
        # Faz o upload do arquivo
        res = supabase.storage.from_(SUPABASE_BUCKET).upload(key, contents)

        # O retorno pode variar conforme a versão
        # Então validamos de forma genérica e segura
        if hasattr(res, "status_code") and res.status_code >= 400:
            raise Exception(f"Upload error: {res}")
        elif isinstance(res, dict) and res.get("error"):
            raise Exception(res["error"])
        elif not res:
            raise Exception("Empty response from Supabase upload")

        # Obter URL pública
        public_url = supabase.storage.from_(SUPABASE_BUCKET).get_public_url(key)
        if isinstance(public_url, dict):
            public_url = public_url.get("publicURL")
        if not public_url:
            raise Exception("Could not obtain public URL")

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Supabase upload failed: {e}")

    # Salvar metadados no banco
    meta = {"filename": file.filename, "file_url": public_url, "uploader": uploader, "model":model}
    try:
        supabase.table("files").insert(meta).execute()
    except Exception as e:
        print("Failed to insert file metadata:", e)

    # Enviar log ao N8N
    send_log_to_n8n({
        "type": "upload",
        "filename": file.filename,
        "file_url": public_url,
        "uploader": uploader
    })

    return {"file_id": key, "file_url": public_url}


@app.get("/logs")
def get_logs(x_api_key: str = Header(None)):
    verify_api_key(x_api_key)

    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")

    try:
        res = supabase.table("logs").select("*").order("timestamp", desc=True).limit(200).execute()
        return {"data": res.data if hasattr(res, "data") else []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
