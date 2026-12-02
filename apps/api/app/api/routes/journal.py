import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.groq_service import MODEL, MODEL_KWARGS, client

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/journal", tags=["journal"])


class AnalyzeRequest(BaseModel):
    content: str


@router.post("/analyze")
async def analyze_journal(req: AnalyzeRequest):
    try:
        return await _analyze(req.content)
    except Exception:
        logger.exception("Groq journal analysis failed")
        raise HTTPException(status_code=502, detail="The AI service is unavailable. Please try again.")


async def _analyze(content: str) -> dict:
    # Sentiment analysis
    sentiment_response = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": """You are a sentiment analysis AI. 
                Analyze the emotional tone of the journal entry.
                Respond with ONLY one word: positive, neutral, or negative.
                Nothing else."""
            },
            {"role": "user", "content": content}
        ],
        max_tokens=300,
        temperature=0.1,
        **MODEL_KWARGS,
    )

    sentiment_raw = (sentiment_response.choices[0].message.content or "").strip().lower()
    if "positive" in sentiment_raw:
        sentiment = "positive"
    elif "negative" in sentiment_raw:
        sentiment = "negative"
    else:
        sentiment = "neutral"

    # Reflection prompt
    reflection_response = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": """You are Solace, a compassionate AI mental wellness companion.
                After reading someone's journal entry, provide a warm, thoughtful reflection.
                Ask one meaningful follow-up question to encourage deeper self-exploration.
                Keep it to 2-3 sentences max. Be empathetic and non-judgmental."""
            },
            {"role": "user", "content": f"Journal entry: {content}"}
        ],
        max_tokens=600,
        temperature=0.7,
        **MODEL_KWARGS,
    )

    reflection = (reflection_response.choices[0].message.content or "").strip()

    return {
        "sentiment": sentiment,
        "reflection": reflection
    }
