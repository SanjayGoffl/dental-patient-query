from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from app.core.supabase import get_supabase
from app.core.auth import get_current_user, require_staff
from app.core.config import get_settings
from app.models.schemas import AIChatRequest, PatientQueryCreate, PatientQueryResponse
from supabase import Client
import httpx
import json

router = APIRouter(prefix="/ai", tags=["AI Services"])
settings = get_settings()


# ============================================================
# AI CHAT (Report Analysis / Dental Assistant)
# ============================================================
@router.post("/chat")
async def ai_chat(
    data: AIChatRequest,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Send a message to the AI dental assistant."""
    try:
        if data.mode == "private":
            # Use Ollama (local)
            response_text = await _query_ollama(data.message)
        else:
            # Use OpenRouter (Gemini free)
            response_text = await _query_openrouter(data.message)

        # Store messages in database
        session_id = data.session_id or None
        messages_to_insert = [
            {
                "user_id": user["id"],
                "session_id": session_id,
                "role": "user",
                "content": data.message,
                "mode": data.mode,
            },
            {
                "user_id": user["id"],
                "session_id": session_id,
                "role": "assistant",
                "content": response_text,
                "mode": data.mode,
            },
        ]
        db.table("ai_chat_messages").insert(messages_to_insert).execute()

        return {"response": response_text, "session_id": session_id}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI chat failed: {str(e)}",
        )


@router.get("/chat/history")
async def get_chat_history(
    session_id: str = None,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Get chat history for the current user."""
    query = (
        db.table("ai_chat_messages").select("*").eq("user_id", user["id"])
    )
    if session_id:
        query = query.eq("session_id", session_id)
    result = query.order("created_at").limit(100).execute()
    return {"data": result.data}


# ============================================================
# VOICE TRANSCRIPTION (Groq Whisper)
# ============================================================
@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    user=Depends(get_current_user),
):
    """Transcribe audio using Groq Whisper API."""
    if not settings.groq_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Groq API key not configured. Use Web Speech API on the frontend.",
        )

    try:
        audio_bytes = await audio.read()

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {settings.groq_api_key}"},
                files={"file": (audio.filename or "audio.webm", audio_bytes, audio.content_type or "audio/webm")},
                data={"model": "whisper-large-v3", "language": "en"},
                timeout=30.0,
            )
            response.raise_for_status()
            result = response.json()
            return {"text": result.get("text", ""), "language": "en"}
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=e.response.status_code,
            detail=f"Groq transcription failed: {e.response.text}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Transcription failed: {str(e)}",
        )


# ============================================================
# REPORT ANALYSIS
# ============================================================
@router.post("/analyze-report")
async def analyze_report(
    report: UploadFile = File(...),
    mode: str = "public",
    user=Depends(get_current_user),
):
    """Analyze a dental report/image using AI."""
    try:
        file_bytes = await report.read()
        import base64

        file_b64 = base64.b64encode(file_bytes).decode()

        prompt = (
            "You are a dental radiology expert. Analyze this dental image/report "
            "and provide: 1) Key findings, 2) Potential diagnoses, "
            "3) Recommended next steps. Be specific about tooth numbers using FDI notation."
        )

        if mode == "private":
            # Ollama with vision model
            response_text = await _query_ollama(prompt, image_b64=file_b64)
        else:
            # OpenRouter with vision model
            response_text = await _query_openrouter(prompt, image_b64=file_b64)

        return {"analysis": response_text}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Report analysis failed: {str(e)}",
        )


# ============================================================
# OLLAMA STATUS CHECK
# ============================================================
@router.get("/ollama/status")
async def check_ollama_status():
    """Check if Ollama is running locally."""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{settings.ollama_base_url}/api/tags", timeout=3.0
            )
            if response.status_code == 200:
                data = response.json()
                models = [m["name"] for m in data.get("models", [])]
                return {"available": True, "models": models}
    except Exception:
        pass
    return {"available": False, "models": []}


# ============================================================
# PATIENT QUERIES (Ask Doctor)
# ============================================================
@router.post("/patient-query")
async def create_patient_query(
    data: PatientQueryCreate,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Submit a patient query (routes through AI triage first)."""
    # AI triage: simple keyword-based routing
    ai_response = await _triage_query(data.question)

    query_data = {
        "patient_id": user["id"],
        "question": data.question,
        "status": "ai_triaged" if ai_response else "pending",
        "current_level": "junior_resident",  # Route to junior resident after AI
    }

    if ai_response:
        query_data["answer"] = ai_response
        query_data["answered_by_name"] = "AI Assistant"
        query_data["status"] = "answered"

    result = db.table("patient_queries").insert(query_data).execute()
    return result.data[0] if result.data else {}


@router.get("/patient-queries")
async def list_patient_queries(
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Get patient queries (patients see own, staff see assigned)."""
    if user["role"] == "patient":
        result = (
            db.table("patient_queries")
            .select("*")
            .eq("patient_id", user["id"])
            .order("created_at", desc=True)
            .execute()
        )
    else:
        result = (
            db.table("patient_queries")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
    return {"data": result.data}


@router.patch("/patient-queries/{query_id}/respond")
async def respond_to_query(
    query_id: str,
    data: PatientQueryResponse,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    """Doctor responds to a patient query."""
    update_data = {
        "answer": data.answer,
        "answered_by": user["id"],
        "answered_by_name": f"{user.get('name', '')} ({user.get('role', '')})",
        "status": "answered",
    }
    result = (
        db.table("patient_queries")
        .update(update_data)
        .eq("id", query_id)
        .execute()
    )
    return result.data[0] if result.data else {}


# ============================================================
# INTERNAL HELPERS
# ============================================================
async def _query_openrouter(message: str, image_b64: str = None) -> str:
    """Query OpenRouter API (Gemini free models)."""
    if not settings.openrouter_api_key:
        return _fallback_response(message)

    try:
        content = []
        if image_b64:
            content.append(
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:image/png;base64,{image_b64}"},
                }
            )
        content.append({"type": "text", "text": message})

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openrouter_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "google/gemma-3-4b-it:free",
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a helpful dental assistant AI. Provide accurate, concise dental health information. Always recommend consulting a dentist for specific medical advice.",
                        },
                        {"role": "user", "content": content},
                    ],
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
    except Exception as e:
        return _fallback_response(message)


async def _query_ollama(message: str, image_b64: str = None) -> str:
    """Query local Ollama instance."""
    try:
        payload = {
            "model": "qwen3:8b",
            "prompt": message,
            "stream": False,
        }
        if image_b64:
            payload["images"] = [image_b64]

        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.ollama_base_url}/api/generate",
                json=payload,
                timeout=60.0,
            )
            response.raise_for_status()
            data = response.json()
            return data.get("response", "No response from model")
    except Exception as e:
        return f"Ollama is not available. Please ensure it's running at {settings.ollama_base_url}. Error: {str(e)}"


async def _triage_query(question: str) -> str | None:
    """Simple AI triage for patient queries. Returns an answer for common questions, or None to escalate."""
    question_lower = question.lower()

    # Common dental FAQs that AI can answer directly
    faq_responses = {
        "brush": "You should brush your teeth at least twice a day - morning and before bed. Use a soft-bristled toothbrush and fluoride toothpaste. Brush for at least 2 minutes each time.",
        "floss": "Flossing once a day is recommended to remove plaque and food particles between teeth where your toothbrush can't reach.",
        "sensitivity": "Tooth sensitivity can be managed with desensitizing toothpaste. Avoid very hot or cold foods. If sensitivity persists, consult your dentist as it may indicate an underlying issue.",
        "whitening": "Over-the-counter whitening products can help with mild discoloration. For professional results, consult your dentist about in-office whitening treatments.",
        "wisdom tooth": "Wisdom teeth typically emerge between ages 17-25. If you're experiencing pain, swelling, or difficulty opening your mouth, please book an appointment for evaluation.",
        "bleeding gums": "Bleeding gums can indicate gingivitis. Maintain good oral hygiene and use a soft toothbrush. If bleeding persists for more than 2 weeks, please schedule an appointment.",
    }

    for keyword, response in faq_responses.items():
        if keyword in question_lower:
            return response

    return None  # Escalate to doctor


def _fallback_response(message: str) -> str:
    """Fallback response when AI services are unavailable."""
    return (
        "I'm currently unable to connect to the AI service. "
        "Your question has been noted. For urgent dental concerns, "
        "please contact the clinic directly or use the 'Ask Doctor' feature "
        "to have your query routed to a healthcare professional."
    )
