import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CORE_JSON = ROOT / "src" / "data" / "verses.core.json"
OUT_DIR = ROOT / "public" / "audio"
OUT_MP3 = OUT_DIR / "qianziwen-full.mp3"
OUT_CUES = OUT_DIR / "recitation.cues.json"

VOICE = "zh-CN-YunyangNeural"
RATE = "-14%"

# Keyed by exact simplified verse text (immune to index drift!)
TTS_BY_TEXT = {
    "辰宿列张": "辰秀列张",
    "菜重芥姜": "菜仲芥姜",
    "坐朝问道": "坐巢问道",
    "率宾归王": "帅宾归王",
    "盖此身发": "盖此身珐",
    "器欲难量": "器欲难粮",
    "景行维贤": "景形维贤",
    "夙兴温凊": "夙兴温庆",
    "乐殊贵贱": "月殊贵贱",
    "交友投分": "交友投份",
    "都邑华夏": "督邑华夏",
    "家给千兵": "家己千兵",
    "佐时阿衡": "佐时啊衡",
    "说感武丁": "月感武丁",
    "晋楚更霸": "晋楚耕霸",
    "起翦颇牧": "起翦坡牧",
    "禅主云亭": "善主云亭",
    "俶载南亩": "俶宰南亩",
    "庶几中庸": "庶鸡中庸",
    "省躬讥诫": "醒躬讥诫",
    "索居闲处": "索居闲楚",
    "欣奏累遣": "欣奏垒遣",
    "渠荷的历": "渠荷地历",
    "游鹍独运": "游昆独运",
    "属耳垣墙": "主耳垣墙",
    "稽颡再拜": "启颡再拜",
    "璇玑悬斡": "璇玑悬卧",
}

def build_speak_text(verses):
    parts = []
    for i in range(0, len(verses), 2):
        v1 = verses[i]
        v2 = verses[i + 1] if i + 1 < len(verses) else None
        t1 = TTS_BY_TEXT.get(v1["text"], v1["text"])
        if v2:
            t2 = TTS_BY_TEXT.get(v2["text"], v2["text"])
            parts.append(f"{t1}，{t2}。")
        else:
            parts.append(f"{t1}。")
    return "".join(parts)

async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    verses = json.loads(CORE_JSON.read_text(encoding="utf-8"))
    speak_text = build_speak_text(verses)
    print(f"Synthesizing {len(verses)} verses ({len(speak_text)} chars) with {VOICE} @ {RATE}...")

    communicate = edge_tts.Communicate(speak_text, VOICE, rate=RATE, boundary="WordBoundary")
    audio_bytes = bytearray()
    word_events = []

    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_bytes.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            start_ms = round(chunk["offset"] / 10000)
            dur_ms = round(chunk["duration"] / 10000)
            word_events.append({"text": chunk["text"], "startMs": start_ms, "endMs": start_ms + dur_ms})

    OUT_MP3.write_bytes(audio_bytes)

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
        raise RuntimeError(f"Timing char count mismatch: {len(char_timings)} vs {len(verses) * 4}")

    cues = []
    for idx, v in enumerate(verses):
        s4 = char_timings[idx * 4 : idx * 4 + 4]
        cues.append({
            "id": v["id"],
            "startMs": s4[0]["startMs"],
            "endMs": s4[3]["endMs"],
            "chars": [{"pos": j, "startMs": s4[j]["startMs"], "endMs": s4[j]["endMs"]} for j in range(4)],
        })

    payload = {
        "voice": VOICE,
        "voiceLabel": "云扬（沉稳播音男声 · Neural TTS）",
        "rate": RATE,
        "audioUrl": "/audio/qianziwen-full.mp3",
        "totalDurationMs": cues[-1]["endMs"] + 600,
        "polyphoneOverridesCount": len(TTS_BY_TEXT),
        "cues": cues,
    }
    OUT_CUES.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote MP3 ({len(audio_bytes)/1024:.1f} KB) and cues ({OUT_CUES.stat().st_size/1024:.1f} KB), duration={payload['totalDurationMs']/1000:.1f}s")

if __name__ == "__main__":
    asyncio.run(main())
