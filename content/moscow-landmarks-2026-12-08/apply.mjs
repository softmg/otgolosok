// node content/moscow-landmarks-2026-12-08/apply.mjs <drafts.json> dry-run|apply <backup.json> [--group missing|all] [--audio <audio-verification.json>] [--audio-dir <dir>]
// Runs against an isolated DB copy or inside the generator container after owner confirmation.
// Imports missing OSM places via store.importPlaces({ complete: false }) and publishes editorial stories
// (optionally with verified ElevenLabs v4 audio_json) in a single atomic transaction with an idempotency guard and backup.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const popOpt = (name, fallback = null) => {
  const idx = args.indexOf(name);
  if (idx < 0) return fallback;
  const val = args[idx + 1];
  args.splice(idx, 2);
  return val;
};
const group = popOpt("--group", "missing");
const audioReceiptPath = popOpt("--audio", null);
const audioDir = popOpt("--audio-dir", "/data/audio");
const [bundlePath, mode, backupPath] = args;

assert.ok(bundlePath, "Укажите путь к drafts.json");
assert.ok(["dry-run", "apply"].includes(mode), "Режим: dry-run или apply");
assert.ok(["missing", "all"].includes(group), "Группа: missing (10 точек) или all (12 точек)");

const bundle = JSON.parse(readFileSync(bundlePath, "utf8"));
const BUNDLE_ID = bundle.id;
const entries = group === "missing"
  ? bundle.entries.filter((entry) => entry.group === "missing")
  : bundle.entries;
assert.ok(entries.length > 0, "Пустая выборка точек");

const audioByPlace = new Map();
if (audioReceiptPath) {
  const receipt = JSON.parse(readFileSync(audioReceiptPath, "utf8"));
  assert.equal(receipt.complete, true, "Квитанция аудио не завершена");
  for (const item of receipt.items ?? []) {
    assert.equal(item.provider, "elevenlabs", `Неверный провайдер: ${item.placeId}`);
    assert.equal(item.model, "eleven_v4", `Неверная модель: ${item.placeId}`);
    assert.equal(item.voice, "9ivxhQ6xIsHd6R3Xc635", `Неверный логический голос: ${item.placeId}`);
    const mp3Path = join(audioDir, `${item.sha256}.mp3`);
    const bytes = readFileSync(mp3Path);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), item.sha256, `Несовпадение SHA-256 MP3: ${mp3Path}`);
    assert.equal(bytes.length, item.bytes, `Несовпадение размера MP3: ${mp3Path}`);
    audioByPlace.set(item.placeId, {
      url: item.url,
      sha256: item.sha256,
      bytes: item.bytes,
      durationSec: item.durationSec,
      model: item.model,
      voice: item.voice,
      provider: item.provider,
      language: item.language ?? "ru",
      synthetic: true,
    });
  }
  for (const entry of entries) {
    assert.ok(audioByPlace.has(entry.placeId), `Нет аудио в квитанции для ${entry.placeId}`);
  }
}

const backend = process.env.BACKEND_DIR ?? join(process.cwd(), "backend");
const databasePath = process.env.DATABASE_PATH ?? "/data/jobs.sqlite";
const { createContentStore } = await import(pathToFileURL(join(backend, "content-store.mjs")).href);
const { parseStoryText } = await import(pathToFileURL(join(backend, "story-writing.mjs")).href);
const sha = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const parse = (value) => value === null ? null : JSON.parse(value);

// Pre-validate every story before touching SQLite.
for (const entry of entries) {
  const fullText = entry.story.paragraphs.map((p) => p.text).join("\n\n");
  const parsed = parseStoryText(fullText, { profile: "story-v1" });
  assert.equal(parsed.wordCount, entry.story.wordCount, `Несовпадение wordCount: ${entry.placeId}`);
}

let db;
let inTransaction = false;
try {
  db = new DatabaseSync(databasePath, { timeout: 10000 });
  db.function("casefold", (value) => typeof value === "string" ? value.toLocaleLowerCase("ru-RU") : "");
  const store = createContentStore({ db, now: Date.now, transaction: (fn) => fn() });
  const latestApproved = (placeId) => db.prepare(`SELECT * FROM place_texts WHERE place_id=? AND approved_story_json IS NOT NULL
    ORDER BY created_at DESC,rowid DESC LIMIT 1`).get(placeId);

  db.exec("BEGIN IMMEDIATE");
  inTransaction = true;

  const before = { places: [], texts: [], aliases: [] };
  const pendingPlaces = [];
  const pendingStories = [];
  const results = [];

  for (const entry of entries) {
    const place = db.prepare("SELECT * FROM places WHERE id=?").get(entry.placeId);
    const texts = db.prepare("SELECT * FROM place_texts WHERE place_id=? ORDER BY created_at,rowid").all(entry.placeId);
    const alias = db.prepare("SELECT * FROM place_osm_aliases WHERE osm_type=? AND osm_id=?").get(entry.osm.osmType, String(entry.osm.osmId));
    const current = latestApproved(entry.placeId);

    if (current) {
      const marker = parse(current.evidence_json)?.editorialBundle;
      assert.equal(marker?.bundleId, BUNDLE_ID, `Уже есть другая опубликованная редакция: ${entry.placeId}`);
      assert.equal(marker?.storyHash, sha(entry.story), `Изменилась партия: ${entry.placeId}`);
      assert.deepEqual(parse(current.approved_story_json), entry.story, `Другой текст в БД: ${entry.placeId}`);
      results.push({ placeId: entry.placeId, name: entry.name, textId: current.id, skipped: true });
      continue;
    }

    assert.equal(
      db.prepare("SELECT count(*) n FROM content_jobs WHERE place_id=? AND state IN ('queued','retry_wait','working')").get(entry.placeId).n,
      0,
      `Активное задание исследования: ${entry.placeId}`
    );

    if (place) before.places.push(place);
    if (texts.length) before.texts.push(...texts);
    if (alias) before.aliases.push(alias);

    pendingPlaces.push({
      placeId: entry.placeId,
      osmType: entry.osm.osmType,
      osmId: entry.osm.osmId,
      name: entry.name,
      location: entry.location,
      geometry: { type: "Point", coordinates: [entry.location.lon, entry.location.lat] },
      tags: entry.osm.tags,
      provenance: {
        source: "OpenStreetMap",
        osmType: entry.osm.osmType,
        osmId: entry.osm.osmId,
        retrievedAt: bundle.createdAt,
        bundleId: BUNDLE_ID,
      },
    });
    pendingStories.push({ entry, existed: Boolean(place) });
  }

  if (mode === "apply" && pendingStories.length) {
    assert.ok(backupPath, "Для режима apply нужен путь резервного снимка");
    writeFileSync(
      backupPath,
      JSON.stringify({ bundleId: BUNDLE_ID, group, createdAt: new Date().toISOString(), before }, null, 2) + "\n",
      { flag: "wx", mode: 0o600 }
    );
  }

  let importResult = null;
  if (pendingPlaces.length) {
    importResult = store.importPlaces({
      source: `editorial:${BUNDLE_ID}`,
      sourceSha256: sha(pendingPlaces),
      rulesVersion: "editorial-manual-v1",
      coverage: "moscow-partial",
      places: pendingPlaces,
    }, { complete: false });
  }

  const timestamp = new Date().toISOString();
  for (const { entry, existed } of pendingStories) {
    const storyJson = JSON.stringify(entry.story);
    const audioObj = audioByPlace.get(entry.placeId) ?? null;
    const audioJson = audioObj ? JSON.stringify(audioObj) : null;
    const textId = randomUUID();
    const inputKey = sha({ bundleId: BUNDLE_ID, placeId: entry.placeId, story: entry.story });
    const evidence = {
      placeName: entry.name,
      resolvedAddress: entry.address,
      sources: entry.story.sources,
      facts: entry.story.facts,
      editorialBundle: { bundleId: BUNDLE_ID, storyHash: sha(entry.story), audioSha256: audioObj?.sha256 ?? null },
    };
    db.prepare(`INSERT INTO place_texts
      (id,place_id,input_key,profile,content_hash,story_json,evidence_json,verification,audio_json,approved_story_json,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(textId, entry.placeId, inputKey, "story-v1", sha(entry.story), storyJson, JSON.stringify(evidence), "editorial", audioJson, storyJson, timestamp);
    store.invalidatePlaceTranslations(entry.placeId, textId);

    const published = store.getPublishedPlace(entry.placeId);
    assert.ok(published, `Точка не опубликовалась: ${entry.placeId}`);
    assert.deepEqual(published.text.story, entry.story, `Расхождение опубликованного текста: ${entry.placeId}`);
    if (audioObj) assert.equal(published.text.audio?.sha256, audioObj.sha256, `Не привязалось аудио: ${entry.placeId}`);
    results.push({
      placeId: entry.placeId,
      name: entry.name,
      created: !existed,
      textId,
      wordCount: entry.story.wordCount,
      audioSha256: audioObj?.sha256 ?? null,
      audioDurationSec: audioObj?.durationSec ?? null,
    });
  }

  db.exec(mode === "apply" ? "COMMIT" : "ROLLBACK");
  inTransaction = false;
  console.log(JSON.stringify({ mode, group, bundleId: BUNDLE_ID, importId: importResult?.id ?? null, count: results.length, results }, null, 2));
} catch (error) {
  if (inTransaction) db?.exec("ROLLBACK");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  db?.close();
}
