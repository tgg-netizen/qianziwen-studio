import asyncio
import json
import os
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CORE_JSON = ROOT / "src" / "data" / "verses.core.json"
OUT_DIR = ROOT / "public" / "audio"
OUT_MP3 = OUT_DIR / "qianziwen-full.mp3"
OUT_CUES = OUT_DIR / "recitation.cues.json"

VOICE = "zh-CN-YunyangNeural"
RATE = "-14%"

# Classical polyphone homophone overrides for TTS pronunciation ONLY
# Display subtitles always use canonical text from verses.core.json!
TTS_OVERRIDES = {
    4: "辰秀列张",
    16: "菜仲芥姜",
    27: "坐巢问道",
    32: "帅宾归王",
    37: "盖此身珐",
    48: "器欲难粮",
    51: "景形维贤",
    66: "夙兴温庆",
    81: "月殊贵贱",
    91: "交友投份",
    103: "督邑华夏",
    126: "家己千兵",
    134: "佐时啊衡",
    140: "月感武丁",
    143: "晋楚耕霸",
    149: "起翦坡牧",
    156: "善主云亭",
    167: "俶宰南亩",
    173: "庶鸡中庸",
    179: "醒躬讥诫",
    185: "索居闲楚",
    189: "欣奏垒遣",
    191: "渠荷地历",
    197: "游昆独运",
    202: "主耳垣墙",
    221: "启颡再拜",
    241: "璇玑悬卧",
}

def build_speak_text(verses):
    parts = []
    for i in range(0, len(verses), 2):
        v1 = verses[i]
        v2 = verses[i + 1] if i + 1 < len(verses) else None
        t1 = TTS_OVERRIDES.get(v1["id"], v1["text"])
        if v2:
            t2 = TTS_OVERRIDES.get(v2["id"], v2["text"])
            parts.append(f"{t1}，{t2}。")
        else:
            parts.append(f"{t1}。")
    return "".join(parts)

async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    verses = json.loads(CORE_JSON.read_text(encoding="utf-8"))
    speak_text = build_speak_text(verses)
    print(f"Synthesizing {len(verses)} verses ({len(speak_text)} chars) with {VOICE} @ {RATE}...")

    # Use WordBoundary to get exact sub-word timestamps
    communicate = edge_tts.Communicate(
        speak_text,
        VOICE,
        rate=RATE,
        boundary="WordBoundary",
    )

    audio_bytes = bytearray()
    word_events = []

    async for chunk in communicate.stream():
        ctype = chunk["type"]
        if ctype == "audio":
            audio_bytes.extend(chunk["data"])
        elif ctype == "WordBoundary":
            # offset & duration are in 100-nanosecond ticks -> convert to ms
            start_ms = round(chunk["offset"] / 10000)
            dur_ms = round(chunk["duration"] / 10000)
            word_events.append({
                "text": chunk["text"],
                "startMs": start_ms,
                "endMs": start_ms + dur_ms,
            })

    OUT_MP3.write_bytes(audio_bytes)
    print(f"Wrote MP3: {OUT_MP3} ({len(audio_bytes) / 1024:.1f} KB), word events: {len(word_events)}")

    # Expand word_events into a flat list of 1,000 char timings (proportional within each word token)
    char_timings = []
    for ev in word_events:
        tok = "".join(ch for ch in ev["text"] if ch.strip() and ch not in "，。、；：！？「」『』（）")
        if not tok:
            continue
        n = len(tok)
        span = max(1, ev["endMs"] - ev["startMs"])
        for j, ch in enumerate(tok):
            cs = round(ev["startMs"] + (span * j) / n)
            ce = round(ev["startMs"] + (span * (j + 1)) / n)
            char_timings.append({"ch": ch, "startMs": cs, "endMs": ce})

    print(f"Expanded char timings: {len(char_timings)} (expected {len(verses) * 4})")
    if len(char_timings) != len(verses) * 4:
        raise RuntimeError(f"Timing char count mismatch: {len(char_timings)} vs {len(verses) * 4}")

    cues = []
    for idx, v in enumerate(verses):
        slice_4 = char_timings[idx * 4 : idx * 4 + 4]
        chars = [
            {
                "pos": j,
                "startMs": slice_4[j]["startMs"],
                "endMs": slice_4[j]["endMs"],
            }
            for j in range(4)
        ]
        cues.append({
            "id": v["id"],
            "startMs": slice_4[0]["startMs"],
            "endMs": slice_4[3]["endMs"],
            "chars": chars,
        })

    payload = {
        "voice": VOICE,
        "voiceLabel": "云扬（沉稳播音男声 · Neural TTS）",
        "rate": RATE,
        "audioUrl": "/audio/qianziwen-full.mp3",
        "totalDurationMs": cues[-1]["endMs"] + 600,
        "polyphoneOverridesCount": len(TTS_OVERRIDES),
        "cues": cues,
    }
    OUT_CUES.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote cues: {OUT_CUES} ({OUT_CUES.stat().st_size / 1024:.1f} KB), total duration: {payload['totalDurationMs']/1000:.1f}s")

if __name__ == "__main__":
    asyncio.run(main())
