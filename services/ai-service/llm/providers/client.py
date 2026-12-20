import json
import logging

import httpx

from app.core import settings


def generate(prompt, data, schema, tools=None):
    if not settings.KEY:
        return None
    messages = [
        {"role": "system", "content": prompt},
        {"role": "user", "content": json.dumps(data, ensure_ascii=False)},
    ]
    body = {
        "model": settings.MODEL,
        "messages": messages,
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": schema.__name__,
                "strict": True,
                "schema": schema.model_json_schema(),
            },
        },
    }
    try:
        with httpx.Client(
            timeout=8, headers={"Authorization": "Bearer " + settings.KEY}
        ) as client:
            for step in range(3):
                if tools and step < 2:
                    body["tools"] = tools.definitions
                else:
                    body.pop("tools", None)
                msg = (
                    client.post(settings.LLM_URL + "/chat/completions", json=body)
                    .raise_for_status()
                    .json()["choices"][0]["message"]
                )
                if not msg.get("tool_calls"):
                    return schema.model_validate_json(msg["content"])
                messages.append(msg)
                if not tools or len(msg["tool_calls"]) > 5:
                    break
                for call in msg["tool_calls"]:
                    fn = call["function"]
                    result = tools.call(fn["name"], json.loads(fn["arguments"]))
                    messages.append(
                        {
                            "role": "tool",
                            "tool_call_id": call["id"],
                            "content": json.dumps(result, ensure_ascii=False)[:12000],
                        }
                    )
    except (ValueError, TypeError, KeyError, IndexError, httpx.HTTPError):
        logging.getLogger(__name__).warning("Provider failed, using offline logic")
    return None
