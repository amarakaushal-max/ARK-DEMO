import json
from pathlib import Path
from typing import List, Literal

from groq import Groq

from app.agents.sandbox import execute_python_code
from app.core.config import settings

SKILLS_DIR = Path(__file__).resolve().parent / "skills"

CODE_MODE_SYSTEM_ADDENDUM = """
You have access to **Code Mode** via a single tool: `execute_python`.
Instead of querying APIs directly or dumping massive raw responses into context, write short Python scripts that import from `app.sdk.ark_tools`:
- `get_github_stats(username: str) -> dict`
- `get_leetcode_stats(username: str) -> dict`
- `get_codechef_stats(username: str) -> dict`
- `get_hackerrank_stats(username: str) -> dict`
- `web_search(query: str, max_results: int = 5) -> list[dict]`

ALWAYS execute code to fetch live data rather than making up answers.
In your Python script, filter and aggregate the results, and `print()` only the concise structured outcome.
"""

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "execute_python",
            "description": "Execute a Python script in the ARK Code Mode sandbox to query GitHub, LeetCode, CodeChef, HackerRank, or Web Search.",
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {
                        "type": "string",
                        "description": "Valid Python 3 code importing from app.sdk.ark_tools and printing the final summary.",
                    }
                },
                "required": ["code"],
            },
        },
    }
]


def load_skills(skill_names: List[str]) -> str:
    parts = []
    for name in skill_names:
        path = SKILLS_DIR / f"{name}.md"
        if path.exists():
            parts.append(path.read_text(encoding="utf-8"))
    return "\n\n---\n\n".join(parts)


def run_agent(
    prompt: str,
    skills: List[str],
    use_code_mode: bool = True,
    provider: Literal["groq", "openrouter"] = "groq",
) -> str:
    if provider == "openrouter":
        api_key = settings.OPENROUTER_API_KEY or settings.GROQ_API_KEY
        model = (
            settings.OPENROUTER_MODEL
            if settings.OPENROUTER_API_KEY
            else settings.GROQ_MODEL
        )
        if not api_key:
            return "Set OPENROUTER_API_KEY or GROQ_API_KEY in backend/.env to run the agent."
        client = Groq(api_key=api_key, base_url="https://openrouter.ai/api/v1")
    else:
        api_key = settings.GROQ_API_KEY
        model = settings.GROQ_MODEL
        if not api_key:
            return "GROQ_API_KEY is not set. Add it to backend/.env to run the agent."
        client = Groq(api_key=api_key)

    system_prompt = load_skills(skills)
    if use_code_mode:
        system_prompt += "\n\n" + CODE_MODE_SYSTEM_ADDENDUM

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": prompt},
    ]

    for _ in range(5):  # tool-call iterations
        kwargs = {
            "model": model,
            "messages": messages,
            "temperature": 0.3,
        }
        if use_code_mode:
            kwargs["tools"] = TOOLS
            kwargs["tool_choice"] = "auto"

        response = client.chat.completions.create(**kwargs)
        msg = response.choices[0].message

        if not getattr(msg, "tool_calls", None):
            return msg.content or ""

        messages.append(msg)
        for tool_call in msg.tool_calls:
            if tool_call.function.name == "execute_python":
                args = json.loads(tool_call.function.arguments or "{}")
                code_to_run = args.get("code", "")
                output = execute_python_code(code_to_run)
                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": output,
                    }
                )

    return "Agent reached max iterations without a final response."
