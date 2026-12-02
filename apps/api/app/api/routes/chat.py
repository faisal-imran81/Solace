import json
import logging
from typing import AsyncIterator, Literal

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.services.groq_service import stream_chat

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]


def sse(payload: dict, event: str | None = None) -> str:
    # JSON-encode so newlines inside tokens can't break SSE framing
    prefix = f"event: {event}\n" if event else ""
    return f"{prefix}data: {json.dumps(payload)}\n\n"


@router.post("/")
async def chat(request: ChatRequest) -> StreamingResponse:
    async def generate() -> AsyncIterator[str]:
        try:
            async for token in stream_chat([m.model_dump() for m in request.messages]):
                yield sse({"token": token})
        except Exception:
            logger.exception("Groq chat stream failed")
            yield sse({"error": "The AI service is unavailable. Please try again."}, event="error")
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
