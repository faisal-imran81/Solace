from typing import AsyncIterator

from groq import AsyncGroq

from app.core.config import settings

client = AsyncGroq(api_key=settings.GROQ_API_KEY)
MODEL = settings.GROQ_MODEL
# gpt-oss models reason before answering; keep it light for fast, cheap replies
MODEL_KWARGS = {"reasoning_effort": settings.GROQ_REASONING_EFFORT} if MODEL.startswith("openai/gpt-oss") else {}

SYSTEM_PROMPT = """You are Solace, a compassionate AI mental wellness companion.
You provide emotional support and active listening.
You use evidence-based coping strategies.
You are warm and non-judgmental.
You never diagnose or prescribe.
You always encourage professional help when needed."""


async def stream_chat(messages: list[dict[str, str]]) -> AsyncIterator[str]:
    stream = await client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "system", "content": SYSTEM_PROMPT}, *messages],
        stream=True,
        temperature=0.7,
        max_tokens=1024,
        **MODEL_KWARGS,
    )
    async for chunk in stream:
        delta = chunk.choices[0].delta if chunk.choices else None
        if delta and delta.content:
            yield delta.content
