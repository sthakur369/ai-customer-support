"""Small JSON-only LLM client supporting OpenAI and native Google Gemini."""
import json
import time
from functools import lru_cache
from pathlib import Path
from config.settings import (
    GEMINI_API_KEY,
    LLM_MODEL,
    LLM_PROVIDER,
    LLM_TEMPERATURE,
    LLM_TIMEOUT_SECONDS,
    OPENAI_API_KEY,
)

PROMPT_DIR = Path(__file__).resolve().parent / "prompts"


@lru_cache(maxsize=1)
def get_client():
    if LLM_PROVIDER == "gemini":
        from google import genai
        from google.genai import types
        if not GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is missing.")
        return genai.Client(
            api_key=GEMINI_API_KEY,
            http_options=types.HttpOptions(timeout=LLM_TIMEOUT_SECONDS * 1000),
        )
    if LLM_PROVIDER == "openai":
        from openai import OpenAI
        return OpenAI(api_key=OPENAI_API_KEY or None, timeout=LLM_TIMEOUT_SECONDS, max_retries=1)
    raise ValueError(f"Unsupported LLM_PROVIDER: {LLM_PROVIDER!r}. Use 'openai' or 'gemini'.")


def load_prompt(name: str) -> str:
    return (PROMPT_DIR / f"{name}.md").read_text(encoding="utf-8")


def ask_json(prompt_name: str, payload: dict) -> tuple[dict, float]:
    prompt = load_prompt(prompt_name)
    started = time.perf_counter()

    if LLM_PROVIDER == "gemini":
        from google.genai import types
        response = get_client().models.generate_content(
            model=LLM_MODEL,
            contents=json.dumps(payload, ensure_ascii=False),
            config=types.GenerateContentConfig(
                system_instruction=prompt,
                response_mime_type="application/json",
                temperature=LLM_TEMPERATURE,
                thinking_config=types.ThinkingConfig(thinking_level="medium"),
            ),
        )
        content = response.text or "{}"
    else:
        request = {
            "model": LLM_MODEL,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": prompt},
                {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
            ],
        }
        # GPT-6 models are reasoning models: Chat Completions does not accept
        # temperature for them. Use reasoning_effort="none" for these short,
        # structured classification/decision calls.
        if LLM_MODEL.lower().startswith("gpt-6"):
            request["reasoning_effort"] = "none"
        else:
            request["temperature"] = LLM_TEMPERATURE
        response = get_client().chat.completions.create(**request)
        content = response.choices[0].message.content or "{}"

    latency = time.perf_counter() - started
    result = json.loads(content)
    if not isinstance(result, dict):
        raise ValueError("LLM returned a non-object JSON response")
    return result, round(latency, 4)
