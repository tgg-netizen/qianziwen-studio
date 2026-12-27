"""
Pluggable multi-voice TTS generator for 《千字文·千机星图》.

Supported providers (--provider):
  - edge-tts      : Free Microsoft Edge Neural TTS with exact WordBoundary cues (default)
  - openai-compat : Any OpenAI-compatible /v1/audio/speech endpoint (set TTS_API_KEY env var)
  - azure         : Azure Speech REST API (set AZURE_SPEECH_KEY & AZURE_SPEECH_REGION env vars)
  - custom-http   : Simple POST JSON {text, voice, rate} returning audio/mpeg bytes

Examples:
  # Generate the 4 built-in voices and update public/audio/voices.json:
  python3 scripts/generate-voice.py --all-builtin

  # Generate a new custom voice from an OpenAI-compatible endpoint:
  TTS_API_KEY=sk-xxx python3 scripts/generate-voice.py \
    --provider openai-compat \
    --base-url https://api.openai.com/v1 \
    --model tts-1-hd \
    --voice alloy \
    --id custom-alloy \
    --label-simp "Alloy · 定制音色" \
    --label-trad "Alloy · 客製音色"
"""

import argparse
import asyncio
import json
import os
import urllib.request
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CORE_JSON = ROOT / "src" / "data" / "verses.core.json"
OVERRIDES_JSON = ROOT / "scripts" / "pronunciation-overrides.json"
OUT_DIR = ROOT / "public" / "audio"
VOICES_MANIFEST = OUT_DIR / "voices.json"

CACHE_VER = "2"

BUILTIN_VOICES = [
    {
        "id": "yunyang",
        "edgeVoice": "zh-CN-YunyangNeural",
        "rate": "-14%",
        "label": {"simp": "云扬 · 播音男声", "trad": "雲揚 · 播音男聲"},
        "tag": {"simp": "正音", "trad": "正音"},
        "desc": {"simp": "沉稳庄重，适合晨读正音", "trad": "沉穩莊重，適合晨讀正音"},
    },
    {
        "id": "xiaoxiao",
        "edgeVoice": "zh-CN-XiaoxiaoNeural",
        "rate": "-16%",
        "label": {"simp": "晓晓 · 温润女声", "trad": "曉曉 · 溫潤女聲"},
        "tag": {"simp": "助眠", "trad": "助眠"},
        "desc": {"simp": "柔和温暖，适合睡前伴读", "trad": "柔和溫暖，適合睡前伴讀"},
    },
    {
        "id": "yunxi",
        "edgeVoice": "zh-CN-YunxiNeural",
        "rate": "-14%",
        "label": {"simp": "云希 · 朗诵男声", "trad": "雲希 · 朗誦男聲"},
        "tag": {"simp": "沉浸", "trad": "沉浸"},
        "desc": {"simp": "清朗舒展，适合卷轴连读", "trad": "清朗舒展，適合卷軸連讀"},
    },
    {
        "id": "yunjhe",
        "edgeVoice": "zh-TW-YunJheNeural",
        "rate": "-14%",
        "label": {"simp": "云哲 · 国语男声", "trad": "雲哲 · 國語男聲"},
        "tag": {"simp": "繁体", "trad": "繁體"},
        "desc": {"simp": "舒缓典雅，推荐繁体语境搭配", "trad": "舒緩典雅，推薦繁體語境搭配"},
    },
]


def load_overrides() -> dict:
    if not OVERRIDES_JSON.exists():
        return {}
    return json.loads(OVERRIDES_JSON.read_text(encoding="utf-8")).get("overrides", {})


def build_speak_text(verses: list, overrides: dict) -> str:
    parts = []
    for i in range(0, len(verses), 2):
        v1 = verses[i]
        v2 = verses[i + 1] if i + 1 < len(verses) else None
        t1 = overrides.get(v1["text"], v1["text"])
        if v2:
            t2 = overrides.get(v2["text"], v2["text"])
            parts.append(f"{t1}，{t2}。")
        else:
            parts.append(f"{t1}。")
    return "".join(parts)


def build_uniform_cues(verses: list, total_ms: int) -> list:
    """Fallback proportional cues for providers without WordBoundary timestamps."""
    step = total_ms / len(verses)
    cues = []
    for idx, v in enumerate(verses):
        start = round(idx * step)
        end = round((idx + 1) * step - 120)
        span = max(400, end - start)
        cues.append({
            "id": v["id"],
            "startMs": start,
            "endMs": end,
            "chars": [
                {
                    "pos": j,
                    "startMs": round(start + span * j / 4),
                    "endMs": round(start + span * (j + 1) / 4),
                }
                for j in range(4)
            ],
        })
    return cues


async def synth_edge_tts(verses: list, overrides: dict, voice_id: str, edge_voice: str, rate: str, label: dict, tag: dict, desc: dict) -> dict:
    speak_text = build_speak_text(verses, overrides)
    print(f"[edge-tts] Synthesizing '{voice_id}' ({edge_voice} @ {rate})...")
    comm = edge_tts.Communicate(speak_text, edge_voice, rate=rate, boundary="WordBoundary")
    audio_bytes = bytearray()
    word_events = []

    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            audio_bytes.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            s_ms = round(chunk["offset"] / 10000)
            d_ms = round(chunk["duration"] / 10000)
            word_events.append({"text": chunk["text"], "startMs": s_ms, "endMs": s_ms + d_ms})

    mp3_path = OUT_DIR / f"qianziwen-{voice_id}.mp3"
    cues_path = OUT_DIR / f"qianziwen-{voice_id}.cues.json"
    mp3_path.write_bytes(audio_bytes)

    char_timings = []
    for ev in word_events:
        tok = "".join(ch for ch in ev["text"] if ch.strip() and ch not in "，。、；：！？「」『』（）")
        if not tok:
            continue
        n = len(tok)
        span = max(1, ev["endMs"] - ev["startMs"])
        for j, ch in enumerate(tok):
            char_timings.append({
                "ch": ch,
                "startMs": round(ev["startMs"] + (span * j) / n),
                "endMs": round(ev["startMs"] + (span * (j + 1)) / n),
            })

    if len(char_timings) != len(verses) * 4:
        print(f"  ⚠️ WordBoundary expanded={len(char_timings)} != {len(verses)*4}; using proportional fallback.")
        est_ms = round((len(audio_bytes) * 8) / 48)  # 48kbps CBR
        cues = build_uniform_cues(verses, est_ms)
    else:
        cues = []
        for idx, v in enumerate(verses):
            s4 = char_timings[idx * 4 : idx * 4 + 4]
            cues.append({
                "id": v["id"],
                "startMs": s4[0]["startMs"],
                "endMs": s4[3]["endMs"],
                "chars": [{"pos": j, "startMs": s4[j]["startMs"], "endMs": s4[j]["endMs"]} for j in range(4)],
            })

    total_ms = cues[-1]["endMs"] + 600
    cues_payload = {
        "voice": edge_voice,
        "voiceLabel": label["simp"],
        "rate": rate,
        "audioUrl": f"/audio/qianziwen-{voice_id}.mp3?v={CACHE_VER}",
        "totalDurationMs": total_ms,
        "polyphoneOverridesCount": len(overrides),
        "cues": cues,
    }
    cues_path.write_text(json.dumps(cues_payload, ensure_ascii=False), encoding="utf-8")
    print(f"  ✅ {mp3_path.name} ({len(audio_bytes)/1024:.1f} KB), {total_ms/1000:.1f}s")
    return {
        "id": voice_id,
        "label": label,
        "tag": tag,
        "desc": desc,
        "audioUrl": f"/audio/qianziwen-{voice_id}.mp3?v={CACHE_VER}",
        "cuesUrl": f"/audio/qianziwen-{voice_id}.cues.json?v={CACHE_VER}",
        "durationMs": total_ms,
        "provider": "edge-tts",
        "voiceCode": edge_voice,
    }


def synth_openai_compat(verses: list, overrides: dict, args) -> dict:
    api_key = os.environ.get("TTS_API_KEY", "")
    url = args.base_url.rstrip("/") + "/audio/speech"
    speak_text = build_speak_text(verses, overrides)
    body = json.dumps({"model": args.model, "voice": args.voice, "input": speak_text, "response_format": "mp3"}).encode("utf-8")
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    print(f"[openai-compat] POST {url} -> {args.id}")
    with urllib.request.urlopen(req, timeout=180) as resp:
        audio_bytes = resp.read()
    mp3_path = OUT_DIR / f"qianziwen-{args.id}.mp3"
    cues_path = OUT_DIR / f"qianziwen-{args.id}.cues.json"
    mp3_path.write_bytes(audio_bytes)
    est_ms = round((len(audio_bytes) * 8) / 64)
    cues = build_uniform_cues(verses, est_ms)
    cues_path.write_text(json.dumps({
        "voice": args.voice,
        "voiceLabel": args.label_simp,
        "rate": "1.0",
        "audioUrl": f"/audio/qianziwen-{args.id}.mp3?v={CACHE_VER}",
        "totalDurationMs": est_ms,
        "polyphoneOverridesCount": len(overrides),
        "cues": cues,
    }, ensure_ascii=False), encoding="utf-8")
    return {
        "id": args.id,
        "label": {"simp": args.label_simp, "trad": args.label_trad or args.label_simp},
        "tag": {"simp": "定制", "trad": "客製"},
        "desc": {"simp": f"通过 {args.model} 生成", "trad": f"透過 {args.model} 生成"},
        "audioUrl": f"/audio/qianziwen-{args.id}.mp3?v={CACHE_VER}",
        "cuesUrl": f"/audio/qianziwen-{args.id}.cues.json?v={CACHE_VER}",
        "durationMs": est_ms,
        "provider": "openai-compat",
        "voiceCode": args.voice,
    }


def upsert_manifest(entry: dict):
    if VOICES_MANIFEST.exists():
        doc = json.loads(VOICES_MANIFEST.read_text(encoding="utf-8"))
    else:
        doc = {"defaultVoiceId": "yunyang", "version": CACHE_VER, "voices": []}
    doc["version"] = CACHE_VER
    doc["voices"] = [v for v in doc["voices"] if v["id"] != entry["id"]] + [entry]
    VOICES_MANIFEST.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--all-builtin", action="store_true")
    parser.add_argument("--provider", default="edge-tts", choices=["edge-tts", "openai-compat"])
    parser.add_argument("--base-url", default="https://api.openai.com/v1")
    parser.add_argument("--model", default="tts-1-hd")
    parser.add_argument("--voice", default="zh-CN-YunyangNeural")
    parser.add_argument("--rate", default="-14%")
    parser.add_argument("--id", default="custom")
    parser.add_argument("--label-simp", default="自定义音色")
    parser.add_argument("--label-trad", default="自訂音色")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    verses = json.loads(CORE_JSON.read_text(encoding="utf-8"))
    overrides = load_overrides()

    if args.all_builtin:
        entries = []
        for cfg in BUILTIN_VOICES:
            e = await synth_edge_tts(verses, overrides, cfg["id"], cfg["edgeVoice"], cfg["rate"], cfg["label"], cfg["tag"], cfg["desc"])
            entries.append(e)
        VOICES_MANIFEST.write_text(
            json.dumps({"defaultVoiceId": "yunyang", "version": CACHE_VER, "voices": entries}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(f"✅ Wrote {VOICES_MANIFEST} with {len(entries)} voices.")
    elif args.provider == "edge-tts":
        e = await synth_edge_tts(
            verses, overrides, args.id, args.voice, args.rate,
            {"simp": args.label_simp, "trad": args.label_trad},
            {"simp": "定制", "trad": "客製"},
            {"simp": args.voice, "trad": args.voice},
        )
        upsert_manifest(e)
    else:
        e = synth_openai_compat(verses, overrides, args)
        upsert_manifest(e)


if __name__ == "__main__":
    asyncio.run(main())
