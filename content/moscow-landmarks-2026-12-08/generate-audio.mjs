// Запуск: PATH="$PWD/../otgolosok-creative/data/tools/bin:$PATH" node --env-file=.env content/moscow-landmarks-2026-12-08/generate-audio.mjs
// Готовые MP3 сохраняются в игнорируемый каталог backend/data/moscow-landmarks-2026-12-08/audio, квитанция — рядом с пакетом.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fetch } from "undici";
import { createNarration } from "../../backend/audio.mjs";
import { createElevenLabsTts, elevenLabsApiKeys, listElevenLabsVoices } from "../../backend/elevenlabs-tts.mjs";
import { createTextNormalizer } from "../../backend/text-normalizer.mjs";

const here = import.meta.dirname;
const bundle = JSON.parse(await readFile(join(here, "drafts.json"), "utf8"));
const entries = bundle.entries.filter((e) => e.group === "missing");
assert.equal(entries.length, 10);

const logicalVoiceId = "9ivxhQ6xIsHd6R3Xc635";
const keys = elevenLabsApiKeys(process.env);
assert.ok(keys.length >= 1, "Не настроены ключи ELEVENLABS_API_KEYS");

const verifiedKeys = [];
const allowedVoiceIds = new Set();
for (const [index, key] of keys.entries()) {
  const voices = await listElevenLabsVoices({ apiKey: key.apiKey, fetchImpl: fetch });
  const match = voices.find((v) => v.label.includes("Отголосок2") && (!key.voice || v.id === key.voice));
  assert.ok(match, `Голос «Отголосок2» не подтверждён для аккаунта #${index + 1}`);
  verifiedKeys.push({ apiKey: key.apiKey, voice: match.id });
  allowedVoiceIds.add(match.id);
}

let actualVoiceIds = [];
const trackedFetch = (url, options) => {
  if (options?.method === "POST" && String(url).includes("/text-to-speech/")) {
    actualVoiceIds.push(decodeURIComponent(String(url).split("/text-to-speech/")[1].split("?")[0]));
  }
  return fetch(url, options);
};

const normalize = Object.assign(createTextNormalizer({ command: resolve(".venv/bin/python") }), {
  version: "ru-normalizr-0.3.0-tts-gum-v1",
});
const tagNarration = Object.assign(async (script) => `[warmly] ${script}`, { version: "fixed-warmly-v1" });
const speech = createElevenLabsTts({
  apiKeys: verifiedKeys,
  voice: logicalVoiceId,
  model: "eleven_v4",
  tagNarration,
  fetchImpl: trackedFetch,
});

const audioDir = resolve("backend/data/moscow-landmarks-2026-12-08/audio");
await mkdir(audioDir, { recursive: true });
const receiptPath = join(here, "audio-verification.json");

let previousItems = [];
try {
  previousItems = JSON.parse(await readFile(receiptPath, "utf8")).items ?? [];
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const sha = (bufOrStr) => createHash("sha256").update(bufOrStr).digest("hex");
const items = [];

for (const entry of entries) {
  const script = entry.story.paragraphs.map((p) => p.text).join("\n\n");
  const spoken = await normalize(script);
  actualVoiceIds = [];
  const audio = await createNarration(entry.story, speech, audioDir, undefined, {
    minDurationSec: 30,
    maxDurationSec: 300,
    normalize,
  });
  assert.equal(audio.provider, "elevenlabs");
  assert.equal(audio.model, "eleven_v4");
  assert.equal(audio.voice, logicalVoiceId);

  const sourceTextSha256 = sha(script);
  const spokenTextSha256 = sha(spoken);
  const previous = previousItems.find(
    (item) => item.order === entry.order && item.placeId === entry.placeId && item.sha256 === audio.sha256 && item.sourceTextSha256 === sourceTextSha256
  );
  const actualVoiceId = actualVoiceIds.at(-1) ?? previous?.actualVoiceId ?? null;
  assert.ok(actualVoiceId && allowedVoiceIds.has(actualVoiceId), `Не установлено происхождение записи: ${entry.placeId}`);

  const bytes = await readFile(join(audioDir, `${audio.sha256}.mp3`));
  assert.equal(sha(bytes), audio.sha256);
  assert.equal(bytes.length, audio.bytes);

  items.push({
    order: entry.order,
    placeId: entry.placeId,
    name: entry.name,
    title: entry.story.title,
    sourceTextSha256,
    spokenTextSha256,
    actualVoiceId,
    ...audio,
  });

  const snapshot = [
    ...items,
    ...previousItems.filter((prev) => !items.some((cur) => cur.order === prev.order)),
  ].sort((a, b) => a.order - b.order);

  const receipt = {
    checkedAt: new Date().toISOString(),
    complete: snapshot.length === entries.length,
    audioDirectory: "backend/data/moscow-landmarks-2026-12-08/audio",
    totalDurationSec: Number(snapshot.reduce((sum, item) => sum + item.durationSec, 0).toFixed(3)),
    items: snapshot,
  };
  const tmp = `${receiptPath}.tmp`;
  await writeFile(tmp, JSON.stringify(receipt, null, 2) + "\n");
  await rename(tmp, receiptPath);
  console.log(`${entry.order}/10 ${entry.name}: ${audio.durationSec.toFixed(2)} с (${audio.bytes} Б, sha=${audio.sha256.slice(0, 12)})`);
}
