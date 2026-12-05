export const meta = {
  name: "daily-episode",
  description:
    "Team Orchestration v2 для ежедневного выпуска Отголоска (Preflight & Infra Gate -> Episode Architect -> Parallel Asset Production -> Pre-Gate & Cross-Family Review -> Locked Render & Audit -> Final Gate -> Scheduled YouTube Publish) с классификацией ошибок, кросс-семейным ревью и разделением контента и кода движка.",
  inputSchema: {
    type: "object",
    required: ["date", "modelChains"],
    additionalProperties: false,
    properties: {
      date: {
        type: "string",
        minLength: 10,
        description: "Целевая дата выпуска по Москве в формате YYYY-MM-DD",
      },
      creativeRoot: {
        type: "string",
        minLength: 1,
        description: "Абсолютный путь к репозиторию otgolosok-creative",
      },
      shortsRoot: {
        type: "string",
        minLength: 1,
        description: "Абсолютный путь к репозиторию otgolosok-shorts",
      },
      maxEarlyAttempts: {
        type: "integer",
        minimum: 1,
        maximum: 3,
        description: "Максимум попыток прохождения --phase early до возврата блокера (по умолчанию 2)",
      },
      earlyStartRole: {
        type: "string",
        enum: ["worker", "visual", null],
        nullable: true,
        description: "Стартовая роль early при возобновлении: visual для остаточных raw-photo/composed-frame, по умолчанию worker",
      },
      allowSecondSameDayAfterHours: {
        type: "integer",
        minimum: 1,
        maximum: 24,
        description: "Минимальная разница в часах для второго выпуска в ту же дату МСК",
      },
      publishScheduled: {
        type: "boolean",
        description: "Выполнить отложенную публикацию на YouTube (private + publishAt) после Final Gate (по умолчанию true)",
      },
      publishAt: {
        type: "string",
        minLength: 20,
        nullable: true,
        description: "Явное будущее время отложенной публикации в ISO-8601 с часовым поясом; если не задано, берётся plan.json -> slotAt",
      },
      viewerSmokeUrl: {
        type: "string",
        minLength: 8,
        nullable: true,
        description: "URL для smoke-проверки viewer на этапе Preflight (по умолчанию https://otgolosok.online/walk)",
      },
      candidateKey: {
        type: "string",
        minLength: 1,
        nullable: true,
        description: "Идентификатор/ревизия кандидата для Фазы 2+: изменение candidateKey вместе с resumeRunId мгновенно переиспользует Preflight из кэша и перезапускает только с Episode Architect",
      },
      modelChains: {
        type: "object",
        required: ["light", "worker", "visual", "architect", "reviewer"],
        additionalProperties: false,
        properties: {
          light: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["provider", "model"],
              additionalProperties: false,
              properties: {
                provider: { type: "string", minLength: 1 },
                model: { type: "string", minLength: 1 },
                reasoningLevel: { type: "string", minLength: 1, nullable: true },
                family: { type: "string", minLength: 1, nullable: true },
              },
            },
          },
          worker: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["provider", "model"],
              additionalProperties: false,
              properties: {
                provider: { type: "string", minLength: 1 },
                model: { type: "string", minLength: 1 },
                reasoningLevel: { type: "string", minLength: 1, nullable: true },
                family: { type: "string", minLength: 1, nullable: true },
              },
            },
          },
          visual: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["provider", "model"],
              additionalProperties: false,
              properties: {
                provider: { type: "string", minLength: 1 },
                model: { type: "string", minLength: 1 },
                reasoningLevel: { type: "string", minLength: 1, nullable: true },
                family: { type: "string", minLength: 1, nullable: true },
              },
            },
          },
          architect: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["provider", "model"],
              additionalProperties: false,
              properties: {
                provider: { type: "string", minLength: 1 },
                model: { type: "string", minLength: 1 },
                reasoningLevel: { type: "string", minLength: 1, nullable: true },
                family: { type: "string", minLength: 1, nullable: true },
              },
            },
          },
          reviewer: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["provider", "model"],
              additionalProperties: false,
              properties: {
                provider: { type: "string", minLength: 1 },
                model: { type: "string", minLength: 1 },
                reasoningLevel: { type: "string", minLength: 1, nullable: true },
                family: { type: "string", minLength: 1, nullable: true },
              },
            },
          },
        },
      },
    },
  },
  outputSchema: {
    type: "object",
    required: ["status", "date", "summary"],
    additionalProperties: true,
    properties: {
      status: {
        enum: ["published", "approved", "already_done", "blocked"],
      },
      date: { type: "string" },
      stage: { type: "string" },
      blockClass: {
        enum: [
          "none",
          "code_bug",
          "infra",
          "candidate_unfit",
          "editorial_blocker",
          "audio_defect",
          "publish_blocker",
        ],
      },
      codeBug: {
        type: "object",
        nullable: true,
        properties: {
          file: { type: "string", nullable: true },
          symptom: { type: "string" },
          reproduction: { type: "string", nullable: true },
        },
      },
      summary: { type: "string" },
      videoPath: { type: "string", nullable: true },
      videoSha256: { type: "string", nullable: true },
      coverPath: { type: "string", nullable: true },
      durableStatus: { type: "string", nullable: true },
      youtubeVideoId: { type: "string", nullable: true },
      youtubeUrl: { type: "string", nullable: true },
      publishAt: { type: "string", nullable: true },
      youtubePublishReceipt: { type: "string", nullable: true },
      modelAudit: {
        type: "array",
        items: {
          type: "object",
          required: ["step", "role", "provider", "model"],
          properties: {
            step: { type: "string" },
            role: { type: "string" },
            provider: { type: "string" },
            model: { type: "string" },
            family: { type: "string" },
            fallbacks: { type: "integer" },
            outcome: { type: "string" },
            errorClass: { type: "string", nullable: true },
          },
        },
      },
    },
  },
  phases: [
    { title: "Preflight & Infra Gate", detail: "YouTube OAuth, слот, проверка Chromium/viewer и независимая сверка" },
    { title: "Plan & Candidate Selection", detail: "Штатный plan-only отбор кандидата без ограничения 3–5-минутного бюджета архитектора" },
    { title: "Episode Architect", detail: "Read-only проверка готового плана, быстрая разведка фото и единый episode-brief.json" },
    { title: "Parallel Asset Production", detail: "Fail-fast Media Gate (Commons -> PastVu API + ensureVisualMaterial) -> parallel(Researcher + Scriptwriter)" },
    { title: "Pre-Gate & Cross-Family Review", detail: "Детерминированный pre-gate, SAFE-контроль, --phase early и кросс-семейный ревьювер" },
    { title: "Locked Render & Audit", detail: "Замороженный контент: ElevenLabs v4, measured-frame, MP4, creative/promo-review и audio-qc" },
    { title: "Final Gate", detail: "Кросс-семейная дисковая сверка SHA-256, квитанций и чистоты scripts/" },
    { title: "Scheduled YouTube Publish", detail: "Отложенная загрузка (private + publishAt) и независимая проверка readback" },
  ],
};

const date = args.date;
const creativeRoot = args.creativeRoot || "/Users/user/projects/ai/otgolosok-creative";
const shortsRoot = args.shortsRoot || "/Users/user/projects/ai/otgolosok-shorts";
const maxEarlyAttempts = args.maxEarlyAttempts || 2;
const minHoursGap = args.allowSecondSameDayAfterHours || 8;
const publishScheduled = args.publishScheduled !== false;
const explicitPublishAt = args.publishAt || null;
const viewerSmokeUrl = args.viewerSmokeUrl || "https://otgolosok.online/walk";
const candidateKey = args.candidateKey || null;
const dailyDir = `${creativeRoot}/data/daily/${date}`;
const runDir = `${dailyDir}/shorts/runs/tomorrow-${date}`;
const workDir = `${creativeRoot}/data/work/auto-${date}`;
const briefPath = `${dailyDir}/episode-brief.json`;
const launchLabel = `online.otgolosok.creative-durable-${date}`;
const modelAudit = [];

const COMMON_RULES = [
  "Перед работой обязательно прочитай канонические домены в /Users/user/projects/ai/otgolosok/docs/instructions/README.md и перечисленные ниже файлы. Если файл недоступен, верни blockClass infra.",
  "Ссылки на правила ниже разрешаются относительно /Users/user/projects/ai/otgolosok/.bb/workflows/daily-episode.js.",
  "Общие домены: engineering.md, providers-and-payloads.md, orchestration.md, episode-state.md, verification.md, publication.md, operations.md (относительно реестра).",
  "Редакционные домены: " + shortsRoot + "/assets/promo-review/editorial.md, visual.md, audio.md, packaging.md. Прочитай полный текст, не только реестр.",
  "Контекст вызова: данные data/daily/" + date + "/ и data/work/auto-" + date + "/; прежний LaunchAgent: " + launchLabel + ".",
  "Общие правила: [ENG-01](../../docs/instructions/engineering.md#eng-01), [ENG-02](../../docs/instructions/engineering.md#eng-02), [ENG-03](../../docs/instructions/engineering.md#eng-03), [ENG-04](../../docs/instructions/engineering.md#eng-04); [PROV-01](../../docs/instructions/providers-and-payloads.md#prov-01), [PROV-02](../../docs/instructions/providers-and-payloads.md#prov-02); [ORCH-01](../../docs/instructions/orchestration.md#orch-01), [ORCH-02](../../docs/instructions/orchestration.md#orch-02), [ORCH-03](../../docs/instructions/orchestration.md#orch-03).",
  "По завершении верни структурированный результат через bb_workflow_result.",
].join("\n");

// Классификатор ошибок (портирован из team-aer + расширен на capacity/stream disconnect/no-JSON)
const ERROR_RULES = [
  ["fallback_quota", true, "selected model is at capacity|at capacity|individual quota|quota reached|quota_exceeded|quota limit|usage limit|account exhausted|upgrade your subscription|worker json response is corrupt:.*⚠"],
  ["fallback_worker_no_json", true, "corrective turns:\\s*(?:the worker did not return a json value|worker json response is corrupt:)"],
  ["non_fallback_schema", false, "bb_workflow_result|ajv|structured output|invalid submission|schema validation|output schema"],
  ["fallback_compact_payload", true, "error running remote compact task:.*(?:\\b413\\b|payload too large|request entity too large)"],
  ["non_fallback_payload", false, "\\b413\\b|payload too large|request entity too large|context length exceeded|prompt too long"],
  ["non_fallback_auth", false, "\\b401\\b|\\b403\\b|unauthorized|unauthenticated|invalid api key|expired session|login required|auth_required"],
  ["non_fallback_config", false, "unsupported reasoning|unknown provider|model is absent|invalid model|not in live catalog|plain properties|must be a non-empty string literal|missing_executable"],
  ["non_fallback_cancelled", false, "permission denied|forbidden by policy|not authorized to edit|approval denied"],
  ["fallback_transport", true, "stream disconnected|stream closed before|\\btimeout\\b|timed out|\\betimedout\\b|request timeout"],
  ["non_fallback_cancelled", false, "\\bcancel(?:led|ed)?\\b|\\babort(?:ed)?\\b"],
  ["fallback_quota", true, "\\b429\\b|rate.?limit|limit reached|too many requests|retry.?after"],
  ["fallback_transport", true, "\\b5\\d{2}\\b|overloaded|overload|\\beconn(?:reset|refused|aborted)\\b|socket hang up|network error|network failure|connection (?:reset|refused|dropped|closed)|service unavailable|bad gateway|gateway timeout|provider_unavailable|internal server error|upstream (?:error|timeout|unavailable|failure|5\\d{2})"],
  ["fallback_worker_opaque", true, "workflow worker failed(?: before attachment completed| while its retry was handed off)?$"],
];

function classifyError(err) {
  const text =
    err && typeof err === "object"
      ? [
          err.status ? `HTTP ${String(err.status)}` : "",
          err.code ? String(err.code) : "",
          err.name ? String(err.name) : "",
          err.message ? String(err.message) : "",
        ]
          .filter(Boolean)
          .join(" ")
      : String(err || "");
  for (let i = 0; i < ERROR_RULES.length; i += 1) {
    const r = ERROR_RULES[i];
    if (new RegExp(r[2], "i").test(text)) {
      return { errorClass: r[0], allowFallback: r[1] };
    }
  }
  return { errorClass: "non_fallback_unknown", allowFallback: false };
}

function inferFamily(spec) {
  if (spec && spec.family) return spec.family;
  const p = String((spec && spec.provider) || "").toLowerCase();
  const m = String((spec && spec.model) || "").toLowerCase();
  if (p === "codex" || m.startsWith("gpt-")) return "codex";
  if (m.includes("gemini")) return "gemini";
  if (m.includes("claude")) return "claude";
  if (m.includes("deepseek")) return "deepseek";
  return p || "unknown";
}

async function invokeLiteralAgent(spec, prompt, stepLabel, phaseName, schema) {
  const key = spec.reasoningLevel
    ? `${spec.provider}/${spec.model}/${spec.reasoningLevel}`
    : `${spec.provider}/${spec.model}`;
  switch (key) {
    case "acp-antigravity/gemini-4-hydrogen/medium":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "acp-antigravity",
        model: "gemini-4-hydrogen",
        reasoningLevel: "medium",
      });
    case "codex/gpt-6-luna/medium":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "codex",
        model: "gpt-6-luna",
        reasoningLevel: "medium",
      });
    case "acp-opencode/opencode/deepseek-v4.1-flash-free/default":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "acp-opencode",
        model: "opencode/deepseek-v4.1-flash-free",
        reasoningLevel: "default",
      });
    case "acp-opencode/opencode/big-pickle/medium":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "acp-opencode",
        model: "opencode/big-pickle",
        reasoningLevel: "medium",
      });
    case "codex/gpt-6.1-sol/high":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "codex",
        model: "gpt-6.1-sol",
        reasoningLevel: "high",
      });
    case "acp-antigravity/claude-sonnet-5-5/high":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "acp-antigravity",
        model: "claude-sonnet-5-5",
        reasoningLevel: "high",
      });
    case "acp-antigravity/gemini-4-neon/high":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "acp-antigravity",
        model: "gemini-4-neon",
        reasoningLevel: "high",
      });
    case "codex/gpt-6.1-terra/high":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "codex",
        model: "gpt-6.1-terra",
        reasoningLevel: "high",
      });
    case "codex/gpt-6-astra/high":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "codex",
        model: "gpt-6-astra",
        reasoningLevel: "high",
      });
    case "acp-antigravity/claude-opus-5-5/high":
      return await agent(prompt, {
        label: stepLabel,
        phase: phaseName,
        schema: schema,
        provider: "acp-antigravity",
        model: "claude-opus-5-5",
        reasoningLevel: "high",
      });
    default:
      throw new Error(`Unsupported literal model spec in daily-episode workflow: ${key}`);
  }
}

/**
 * Запускает роль с классифицированным фолбэком, приоритетным переключением на другую семью
 * при квоте/capacity и опциональным кросс-семейным ревью (`excludeFamily`).
 */
async function runRole(role, stepLabel, prompt, opts = {}) {
  const baseChain = (args.modelChains[role] || []).slice();
  if (!baseChain.length) {
    throw new Error(`No models configured for role "${role}"`);
  }

  let chain = baseChain;
  if (opts.excludeFamily || opts.excludeModelKey) {
    const isExcluded = (c) =>
      (opts.excludeFamily && inferFamily(c) === opts.excludeFamily) ||
      (opts.excludeModelKey && `${c.provider}/${c.model}` === opts.excludeModelKey);
    const cross = chain.filter((c) => !isExcluded(c));
    const same = chain.filter((c) => isExcluded(c));
    chain = opts.strictCrossFamily ? cross : cross.concat(same);
  } else if (opts.preferAlternate && chain.length > 1) {
    const firstFamily = inferFamily(chain[0]);
    const diffIdx = chain.findIndex((c) => inferFamily(c) !== firstFamily);
    if (diffIdx > 0) {
      chain = [chain[diffIdx], ...chain.slice(0, diffIdx), ...chain.slice(diffIdx + 1)];
    } else {
      chain = [chain[1], chain[0], ...chain.slice(2)];
    }
  }

  if (!chain.length) {
    throw new Error(`No eligible cross-family model for role "${role}" at step "${stepLabel}"`);
  }

  const remaining = chain.slice();
  let lastErr = null;
  let attempts = 0;
  let compactPayloadFailed = false;

  while (remaining.length > 0) {
    const spec = remaining.shift();
    const fam = inferFamily(spec);
    try {
      const retryPrompt = compactPayloadFailed && attempts > 0
        ? `${prompt}\nПредыдущая сессия переполнила remote compact. Сначала проверь уже сохранённые на диске правки и валидность receipts штатными проверками; не повторяй выполненную работу без проверки. Не загружай историю или полные контакт-листы. Соблюдай PROV-01: точечный осмотр файлов, полный сериализованный запрос с историей, tools и base64 ниже 9 000 000 байт; если предел нельзя обеспечить, не отправляй.`
        : prompt;
      const value = await invokeLiteralAgent(spec, retryPrompt, stepLabel, opts.phase, opts.schema);
      modelAudit.push({
        step: stepLabel,
        role,
        provider: spec.provider,
        model: spec.model,
        family: fam,
        fallbacks: attempts,
        outcome: "succeeded",
        errorClass: null,
      });
      return { value, selected: { ...spec, family: fam } };
    } catch (err) {
      lastErr = err;
      const cls = classifyError(err);
      const msg = err && err.message ? String(err.message).slice(0, 240) : String(err);
      modelAudit.push({
        step: stepLabel,
        role,
        provider: spec.provider,
        model: spec.model,
        family: fam,
        fallbacks: attempts,
        outcome: "failed",
        errorClass: cls.errorClass,
      });
      log(`[${stepLabel}] (${role}) ${spec.provider}/${spec.model} [${fam}] failed (${cls.errorClass}): ${msg}`);
      if (!cls.allowFallback) {
        throw err;
      }
      if (cls.errorClass === "fallback_compact_payload") {
        compactPayloadFailed = true;
      }
      attempts += 1;
      // При сбое квоты/capacity/транспорта ставим следующую ДРУГУЮ семью первой, чтобы не залипнуть на той же
      const nextDiffIdx = remaining.findIndex((c) => inferFamily(c) !== fam);
      if (nextDiffIdx > 0) {
        const [picked] = remaining.splice(nextDiffIdx, 1);
        remaining.unshift(picked);
      }
    }
  }
  throw lastErr || new Error(`All candidates failed for role "${role}" at step "${stepLabel}"`);
}

function blockedResult(stage, blockClass, summary, extra = {}) {
  return {
    status: "blocked",
    date,
    stage,
    blockClass,
    codeBug: extra.codeBug || null,
    summary,
    videoPath: extra.videoPath || null,
    videoSha256: extra.videoSha256 || null,
    coverPath: extra.coverPath || null,
    durableStatus: extra.durableStatus || null,
    youtubeVideoId: extra.youtubeVideoId || null,
    youtubeUrl: extra.youtubeUrl || null,
    publishAt: extra.publishAt || null,
    youtubePublishReceipt: extra.youtubePublishReceipt || null,
    modelAudit,
  };
}

const codeBugSchema = {
  type: "object",
  nullable: true,
  additionalProperties: false,
  required: ["symptom"],
  properties: {
    file: { type: "string", nullable: true },
    symptom: { type: "string" },
    reproduction: { type: "string", nullable: true },
  },
};

function hasRealCodeBug(bug) {
  return Boolean(bug && typeof bug === "object" && String(bug.symptom || "").trim().length > 0);
}

// ==================== PHASE 1: PREFLIGHT & INFRA GATE ====================
phase("Preflight & Infra Gate");

const preflightSchema = {
  type: "object",
  required: ["slotFree", "alreadyBuilt", "alreadyPublished", "infraOk", "videosChecked", "readbackPath", "historyPath", "summary"],
  additionalProperties: false,
  properties: {
    slotFree: { type: "boolean" },
    alreadyBuilt: { type: "boolean" },
    alreadyPublished: { type: "boolean" },
    infraOk: { type: "boolean" },
    infraIssues: { type: "array", items: { type: "string" } },
    videosChecked: { type: "integer", minimum: 0 },
    latestVideoId: { type: "string", nullable: true },
    readbackPath: { type: "string" },
    historyPath: { type: "string" },
    summary: { type: "string" },
  },
};

const verifyPreflightSchema = {
  type: "object",
  required: ["verified", "slotFree", "alreadyBuilt", "alreadyPublished", "infraOk", "reason"],
  additionalProperties: false,
  properties: {
    verified: { type: "boolean" },
    slotFree: { type: "boolean" },
    alreadyBuilt: { type: "boolean" },
    alreadyPublished: { type: "boolean" },
    infraOk: { type: "boolean" },
    reason: { type: "string" },
  },
};

const preflightPrompt = [
  "Правила этапа: [OPS-01](../../docs/instructions/operations.md#ops-01), [PUB-01](../../docs/instructions/publication.md#pub-01), [VERIFY-01](../../docs/instructions/verification.md#verify-01).",
  `Рабочий каталог: ${creativeRoot}. Целевая дата выпуска (МСК): ${date}.`,
  COMMON_RULES,
  "",
  "Задача Preflight & Infra Gate (быстрый fail-fast за 1–2 минуты):",
  `1. Выгрузи старый LaunchAgent ${launchLabel} если висит (launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/${launchLabel}.plist 2>/dev/null || true), чтобы исключить гонки.`,
  `2. Запусти быструю инфраструктурную проверку: node scripts/preflight-infra-check.mjs --viewer-url ${viewerSmokeUrl} --shorts-root ${shortsRoot} --out ${dailyDir}/preflight-infra.json`,
  "   (проверяет headless Chrome/Chromium, ffmpeg/ffprobe, наличие файлов секретов без печати значений и доступность viewer). Если скрипт вернул infraOk=false — зафиксируй infraIssues (не пытайся чинить Chrome сам).",
  `3. Проверь YouTube-канал UC6iI4xswk8MOTld9b1mL4GQ через РЕАЛЬНЫЙ OAuth-запрос (ключи в ${shortsRoot}/.env, токен в ${shortsRoot}/data/secrets/youtube-token.json; см. scripts/yt-stats.mjs). НЕ читай вчерашний readback вместо OAuth!`,
  `4. Запиши свежие файлы в ${dailyDir}/:`,
  `   - ${dailyDir}/morning-youtube-readback.json ({"date":"${date}","checkedAt":"<ISO>","channelId":"UC6iI4xswk8MOTld9b1mL4GQ","videosChecked":<N>,"scheduledForDate":[...],"publicOnDate":[...],"note":"..."})`,
  `   - ${dailyDir}/operator-research/youtube-channel-history.json (массив видео канала: videoId, title, publishedAt, publishAt, privacyStatus).`,
  `5. Проверь slotFree по PUB-01: разница по времени публикации до слота ${date}T17:30:00Z (Пн–Чт) / ${date}T18:30:00Z (Пт–Вс) превышает ${minHoursGap} часов.`,
  `6. Проверь раздельно alreadyBuilt (${dailyDir}/built.json + валидный MP4 + promo/creative-review ready + ${dailyDir}/durable/status.json === "approved") и alreadyPublished (${dailyDir}/youtube-publish.json со status === "confirmed" или уже запланировано на YouTube).`,
  "7. Верни итог через bb_workflow_result.",
].join("\n");

let preflightRun = await runRole("light", "preflight:oauth-and-infra", preflightPrompt, {
  phase: "Preflight & Infra Gate",
  schema: preflightSchema,
});
let preflight = preflightRun.value;

let preflightCheckRun = await runRole(
  "light",
  "preflight:verify-disk",
  [
    `Независимая кросс-семейная проверка Preflight в ${creativeRoot} для даты ${date}.`,
    COMMON_RULES,
    "",
    "Режим верификации: [VERIFY-01](../../docs/instructions/verification.md#verify-01), включая preflight-infra.json.",
    "Проверь файлы НА ДИСКЕ (не доверяй тексту отчёта):",
    `1. ${dailyDir}/preflight-infra.json существует и отражает статус Chrome/ffmpeg/viewer (infraOk) по [OPS-01](../../docs/instructions/operations.md#ops-01). scripts/preflight-infra-check.mjs подключает scripts/toolchain.mjs (${creativeRoot}/data/tools/bin/ffmpeg и ffprobe). Перепроверка: node scripts/preflight-infra-check.mjs --viewer-url ${viewerSmokeUrl} --shorts-root ${shortsRoot} (без --out).`,
    `2. ${dailyDir}/morning-youtube-readback.json существует, date === "${date}", свежий checkedAt, videosChecked > 0.`,
    `3. ${dailyDir}/operator-research/youtube-channel-history.json существует и содержит непустой массив видео.`,
    `4. Сверь alreadyBuilt, alreadyPublished и slotFree (с учётом порога > ${minHoursGap} ч).`,
    `Отчёт предыдущего агента: ${JSON.stringify(preflight)}`,
  ].join("\n"),
  {
    phase: "Preflight & Infra Gate",
    schema: verifyPreflightSchema,
    excludeFamily: preflightRun.selected.family,
  },
);
let preflightCheck = preflightCheckRun.value;

if (!preflightCheck.verified) {
  log(`Preflight verification failed (${preflightCheck.reason}); retrying on worker role`);
  preflightRun = await runRole(
    "worker",
    "preflight:retry-worker",
    preflightPrompt + `\n\nПредыдущая попытка не прошла независимую проверку: ${preflightCheck.reason}`,
    {
      phase: "Preflight & Infra Gate",
      schema: preflightSchema,
    },
  );
  preflight = preflightRun.value;
  preflightCheckRun = await runRole(
    "light",
    "preflight:verify-disk-2",
    [
      `Повторная независимая проверка файлов Preflight в ${dailyDir} для даты ${date} (VERIFY-01, [VERIFY-01](../../docs/instructions/verification.md#verify-01), включая preflight-infra.json).`,
      `Проверь preflight-infra.json (учти, что scripts/toolchain.mjs добавляет ${creativeRoot}/data/tools/bin/ffmpeg и ffprobe в PATH; при перепроверке запускай node scripts/preflight-infra-check.mjs --viewer-url ${viewerSmokeUrl} --shorts-root ${shortsRoot} без --out), morning-youtube-readback.json, youtube-channel-history.json, built.json, durable/status.json и youtube-publish.json.`,
      `Отчёт worker: ${JSON.stringify(preflight)}`,
      COMMON_RULES,
    ].join("\n"),
    {
      phase: "Preflight & Infra Gate",
      schema: verifyPreflightSchema,
      excludeFamily: preflightRun.selected.family,
    },
  );
  preflightCheck = preflightCheckRun.value;
}

if (!preflightCheck.verified) {
  return blockedResult("preflight", "infra", `Preflight не прошёл независимую верификацию: ${preflightCheck.reason}`);
}

if (!preflightCheck.infraOk) {
  return blockedResult(
    "preflight",
    "infra",
    `Инфраструктурный блокер на Preflight (остановлено до сборки): ${(preflight.infraIssues || []).join("; ") || preflightCheck.reason}`,
  );
}

if (!preflightCheck.slotFree || preflightCheck.alreadyPublished || (preflightCheck.alreadyBuilt && !publishScheduled)) {
  return {
    status: "already_done",
    date,
    stage: "preflight",
    blockClass: "none",
    codeBug: null,
    summary: `Сборка/публикация не требуется: ${preflightCheck.reason} (${preflight.summary})`,
    videoPath: null,
    videoSha256: null,
    coverPath: null,
    durableStatus: null,
    youtubeVideoId: null,
    youtubeUrl: null,
    publishAt: null,
    youtubePublishReceipt: null,
    modelAudit,
  };
}

const skipBuildToPublish = Boolean(preflightCheck.alreadyBuilt && !preflightCheck.alreadyPublished && publishScheduled);
let phase2 = {
  ok: true,
  measuredOk: true,
  promoReviewReady: true,
  audioQcOk: true,
  blockClass: "none",
  codeBug: null,
  videoPath: `${runDir}/promo-video.mp4`,
  videoSha256: null,
  coverPath: `${runDir}/youtube-cover.jpg`,
  durableStatus: "approved",
  errorSummary: null,
  summary: "Локальная сборка уже была одобрена ранее; переход сразу к Final Gate и отложенной публикации.",
};

if (!skipBuildToPublish) {
  // ==================== PHASE 2: PLAN & CANDIDATE SELECTION ====================
  phase("Plan & Candidate Selection");

  const planSelectSchema = {
    type: "object",
    required: ["ok", "hasProposal", "planType", "summary"],
    additionalProperties: false,
    properties: {
      ok: { type: "boolean" },
      hasProposal: { type: "boolean" },
      planType: { enum: ["normal", "creative"] },
      placeId: { type: "string", nullable: true },
      placeName: { type: "string", nullable: true },
      walkShareUrl: { type: "string", nullable: true },
      codeBug: codeBugSchema,
      summary: { type: "string" },
    },
  };

  const planSelectRun = await runRole(
    "light",
    "plan:select-candidate",
    [
      `Задача Plan & Candidate Selection в ${creativeRoot} для даты ${date}.`,
      "Правила этапа: [STATE-01](../../docs/instructions/episode-state.md#state-01), [OPS-01](../../docs/instructions/operations.md#ops-01), [ORCH-01](../../docs/instructions/orchestration.md#orch-01).",
      COMMON_RULES,
      "",
      `1. Проверь ${dailyDir}/plan.json. Если файл уже существует и содержит непустой plan.proposal (id, name, walk.url, recommended===true) — НЕ перезапускай отбор, сразу верни hasProposal: true и метаданные выбранного кандидата.`,
      `2. Если ${dailyDir}/plan.json отсутствует или не содержит plan.proposal — запусти синхронно до полного завершения штатный локальный отбор:`,
      `   npm run tomorrow -- --local --date ${date} --plan-only`,
      "   Не обрывай резервный проход по общему пулу (selection-pool) раньше времени: эта фаза выделена специально, чтобы Episode Architect получил готовый plan.json с plan.proposal.",
      `3. После завершения проверь ${dailyDir}/plan.json на диске: убедись, что plan.proposal заполнен и соответствует формату (normal/creative).`,
      "4. Баг scripts/*.mjs передай через codeBug по [ORCH-01](../../docs/instructions/orchestration.md#orch-01). Не меняй scripts/*.mjs.",
      "5. Верни итог через bb_workflow_result.",
    ].join("\n"),
    {
      phase: "Plan & Candidate Selection",
      schema: planSelectSchema,
    },
  );
  const planSelect = planSelectRun.value;

  if (hasRealCodeBug(planSelect.codeBug)) {
    return blockedResult("plan-selection", "code_bug", `Баг конвейера на этапе Plan & Candidate Selection: ${planSelect.codeBug.symptom}`, {
      codeBug: planSelect.codeBug,
    });
  }
  if (!planSelect.ok || !planSelect.hasProposal) {
    return blockedResult(
      "plan-selection",
      "candidate_unfit",
      `Отбор кандидата не завершился готовым plan.proposal: ${planSelect.summary}`,
    );
  }

  // ==================== PHASE 3: EPISODE ARCHITECT ====================
  phase("Episode Architect");

  const architectSchema = {
    type: "object",
    required: ["readyToProduce", "planType", "placeName", "assetsAlreadyReady", "scriptAlreadyReady", "candidateUnfit", "summary"],
    additionalProperties: false,
    properties: {
      readyToProduce: { type: "boolean" },
      planType: { enum: ["normal", "creative"] },
      placeId: { type: "string", nullable: true },
      placeName: { type: "string" },
      assetsAlreadyReady: { type: "boolean" },
      scriptAlreadyReady: { type: "boolean" },
      candidateUnfit: { type: "boolean" },
      placePhotosFeasibleCount: { type: "integer", minimum: 0 },
      briefPath: { type: "string", nullable: true },
      codeBug: codeBugSchema,
      summary: { type: "string" },
    },
  };

  const architectRun = await runRole(
    "architect",
    "architect:episode-brief",
    [
      `Ты Episode Architect (продюсер-архитектор выпуска) в ${creativeRoot}. Целевая дата: ${date}.${candidateKey ? ` Ревизия/кандидат: ${candidateKey}.` : ""}`,
      `Каталог выпуска: ${dailyDir}. runDir: ${runDir}. workDir: ${workDir}.`,
      COMMON_RULES,
      "",
      "Задача Episode Architect (3–5 минут): [STATE-01](../../docs/instructions/episode-state.md#state-01), [STATE-02](../../docs/instructions/episode-state.md#state-02), [VIS-01](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-01), [OPS-01](../../docs/instructions/operations.md#ops-01).",
      `1. Прочитай готовый ${dailyDir}/plan.json с plan.proposal, подготовленный на фазе Plan & Candidate Selection (STATE-01, OPS-01). НЕ запускай повторный отбор npm run tomorrow --plan-only внутри архитектора; если plan.proposal отсутствует, верни readyToProduce: false.`,
      `2. Проверь текущее состояние на диске:`,
      `   - assetsAlreadyReady: существует ли валидный ${runDir}/visual-material.json (ok===true, result.score>=7, result.distinctSubjects>=3, covered>=3) и все фото на диске с SHA-1;`,
      `   - scriptAlreadyReady: существует ли валидный ${runDir}/script.json (для normal проверяй целостность и привязку через node scripts/episode-pregate.mjs ${runDir} --mode normal --allow-missing-preproduction-input, НЕ сравнивай сырой sha256 файла с каноническим scriptSha256; если pregate ok===true или ${runDir}/preproduction-early.json уже ok===true, ставь scriptAlreadyReady: true и не перезаписывай одобренный/озвученный сценарий; для creative: ${workDir}/script.json + ${workDir}/auto-prepared.json + принятый ${workDir}/script-review.json).`,
      `3. До производства проверь фото кандидата по [VIS-01](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-01), [VIS-02](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-02), [VIS-04](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-04). Используй быстрый батчевый поиск node scripts/photo-search.mjs --geo "<lat>,<lon>" --wiki-page "<ru/en статья>" --category "<Commons категория>" --query "<запрос>" --max-commons-requests 4 --out ${dailyDir}/architect-research/photo-scout.json (приоритет #1 — Wikimedia Commons с открытыми карточками без 403/тайм-аутов, приоритет #2 для архивов — PastVu API по --geo/--pastvu-cid; оставляй Media Hunter >= 10 запросов Commons). Если пакет места непригоден и ни Commons, ни PastVu, ни TinyFish, ни Openverse не позволяют его собрать — верни candidateUnfit: true.`,
      `4. Запиши единый контракт для команды производства в ${briefPath} (JSON):`,
      "   - date, planType, placeId, placeName, walkShareUrl, routeFallbackRequired (boolean);",
      "   - hookAngle (сильный факт + чёткое обещание), keyFacts (список подтверждённых фактов с ссылками на источники), forbiddenClaims;",
      "   - mediaPlan (фото места и иллюстрации по VIS-01/VIS-02/VIS-04, включая конкретные статьи Wikipedia, категории Commons, координаты/CID для PastVu API и поисковые запросы для photo-search.mjs);",
      "   - finalePlan (старт, целевая остановка, вопрос по [PACK-03](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-03)).",
      "5. Баг scripts/*.mjs передай через codeBug по [ORCH-01](../../docs/instructions/orchestration.md#orch-01).",
      "6. Верни структурированный итог через bb_workflow_result.",
    ].join("\n"),
    {
      phase: "Episode Architect",
      schema: architectSchema,
    },
  );
  const arch = architectRun.value;

  if (hasRealCodeBug(arch.codeBug)) {
    return blockedResult("episode-architect", "code_bug", `Баг конвейера на этапе Episode Architect: ${arch.codeBug.symptom}`, {
      codeBug: arch.codeBug,
    });
  }
  if (arch.candidateUnfit || !arch.readyToProduce) {
    return blockedResult(
      "episode-architect",
      "candidate_unfit",
      `Кандидат отклонён на Episode Architect (fail-fast): ${arch.summary}`,
    );
  }

  // ==================== PHASE 3: PARALLEL ASSET PRODUCTION ====================
  phase("Parallel Asset Production");

  const researchSchema = {
    type: "object",
    required: ["ok", "sourcesCount", "summary"],
    additionalProperties: false,
    properties: {
      ok: { type: "boolean" },
      sourcesCount: { type: "integer", minimum: 0 },
      codeBug: codeBugSchema,
      summary: { type: "string" },
    },
  };

  const mediaSchema = {
    type: "object",
    required: ["ok", "distinctPlacePhotos", "commonsRequestsUsed", "summary"],
    additionalProperties: false,
    properties: {
      ok: { type: "boolean" },
      distinctPlacePhotos: { type: "integer", minimum: 0 },
      commonsRequestsUsed: { type: "integer", minimum: 0 },
      candidateUnfit: { type: "boolean" },
      codeBug: codeBugSchema,
      summary: { type: "string" },
    },
  };

  const scriptSchema = {
    type: "object",
    required: ["ok", "scriptPresent", "summary"],
    additionalProperties: false,
    properties: {
      ok: { type: "boolean" },
      scriptPresent: { type: "boolean" },
      codeBug: codeBugSchema,
      summary: { type: "string" },
    },
  };

  const verifyAssetsSchema = {
    type: "object",
    required: ["verified", "visualMaterialOk", "scriptPresent", "pregateOk", "reason"],
    additionalProperties: false,
    properties: {
      verified: { type: "boolean" },
      visualMaterialOk: { type: "boolean" },
      scriptPresent: { type: "boolean" },
      pregateOk: { type: "boolean" },
      blockers: { type: "array", items: { type: "string" } },
      reason: { type: "string" },
    },
  };

  if (!arch.assetsAlreadyReady || !arch.scriptAlreadyReady) {
    // Шаг 3a (Fail-Fast Media Gate): Media Hunter идёт ПЕРВЫМ до Researcher и Scriptwriter,
    // чтобы непригодный по визуалу кандидат отсекался за 10–15 минут без написания сценария в корзину.
    const resMedia = arch.assetsAlreadyReady
      ? {
          value: { ok: true, distinctPlacePhotos: arch.placePhotosFeasibleCount || 3, commonsRequestsUsed: 0, summary: "visual-material уже подтверждён на диске" },
          selected: { provider: "cache", model: "disk", family: "cache" },
        }
      : await runRole(
          "visual",
          "assets:media-hunter",
          [
            "Правила этапа: [VIS-01](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-01), [VIS-02](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-02), [VIS-03](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-03), [VIS-04](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-04), [STATE-02](../../docs/instructions/episode-state.md#state-02), [STATE-03](../../docs/instructions/episode-state.md#state-03).",
            `Роль: Media & Rights Hunter (ранний визуальный гейт до Researcher/Scriptwriter). Рабочий каталог: ${creativeRoot}. Дата: ${date}. Тип: ${arch.planType}.`,
            `Контракт выпуска: прочитай ${briefPath}.`,
            COMMON_RULES,
            "",
            "ЗОНА ВЛАДЕНИЯ (трогай ТОЛЬКО медиа, реестр прав и визуальную часть брифа):",
            `- ${arch.planType === "creative" ? `${workDir}/media/ и ${workDir}/rights.json` : `${runDir}/prepared.json (только stops[0].photos, storyPhotoFraming, storyCutFraming, storyCoverPhotoPosition) и кэш фото`}`,
            `- ${dailyDir}/operator-research/commons-search.json`,
            `- ${runDir}/evidence/source-cards/ (сохранённые API-карточки источников PastVu и др.)`,
            `- ${briefPath} (только уточнение visualBeatNotes / адаптированных формулировок битов под реально найденные фото)`,
            "",
            "Задача:",
            `1. Используй штатный батчевый поисковик node scripts/photo-search.mjs --geo "<lat>,<lon>" --wiki-page "<статья>" --category "<Commons категория>" --query "<запрос>" --max-commons-requests 10 --save-cards ${runDir}/evidence/source-cards --out ${dailyDir}/operator-research/commons-search.json (также доступен точечный запрос --pastvu-cid "<cid1,cid2>").`,
            "   ПРИОРИТЕТ ИСТОЧНИКОВ: (1) Wikimedia Commons (PD / CC0 / CC BY / CC BY-SA — стабильно открываются у внешнего аудитора без 403 и тайм-аутов); (2) PastVu API (--geo / --pastvu-cid) для архивных видов — обязательно сохраняй JSON-карточку photo.giveForPage через --save-cards, указывай реального фотографа из author/source (не подменяй его ником загрузившего) и записывай sourceCard + sourceCardSha256 в объект фото в prepared.json; (3) Openverse / веб-архивы. Избегай сайтов с 403 (например mos.ru), если есть открытый аналог в Commons или PastVu API.",
            "2. Скачай оригиналы/превью, проверь их глазами (без чужих водяных знаков и ТВ-логотипов; у PastVu при необходимости срезай нижнюю плашку waterh), заполни rights.json (или stops[0].photos), сохрани реальные SHA-1/SHA-256 и sourceUrl по VIS-04 и STATE-02.",
            "3. SAFE-КАДРИРОВАНИЕ ПО VIS-03 ДО АУДИТА: при выборе фото и заполнении storyPhotoFraming/storyCutFraming: (a) на первый план shot-0 (0–3 с) не ставь широкоформатное фото с главным вертикальным объектом у самого верхнего края (при fit:'cover' вершина попадает под верхнюю маску Shorts 0–14% высоты); (b) на cover-кропах сдвигай главный предмет левее правой колонки кнопок Shorts (в зону X 4–78% кадра с учётом максимального scaleTo, вне правой маски 84–100%).",
            "4. Прогони штатный ensureVisualMaterial (до 2 попыток), если visual-material.json ещё не готов. Если на 1-й попытке собрано >= 3 разных фото места и >= 4 различимых сюжетов/архивов, но исходный «слепой» proposal из select-walk.mjs упёрся в 1–2 бита без фото — добери архив через Commons/PastVu API и при необходимости честно адаптируй фокус битов в episode-brief.json (строго на тех же facts из plan.json, без выдумок и подмен по VIS-01/VIS-02), затем выполни 2-ю попытку ensureVisualMaterial.",
            "5. Если и после документированного поиска по Commons + PastVu API + Wikipedia + Openverse пакет не проходит ensureVisualMaterial или не набирает >= 3 разных фото места по VIS-02 — верни candidateUnfit: true (Researcher и Scriptwriter тогда не запустятся).",
            "6. script.json, factcheck.md и scripts/*.mjs вне зоны владения (ORCH-01). Верни результат через bb_workflow_result.",
          ].join("\n"),
          { phase: "Parallel Asset Production", schema: mediaSchema },
        );

    if (hasRealCodeBug(resMedia?.value?.codeBug)) {
      return blockedResult("parallel-assets", "code_bug", `Баг конвейера на Media Gate: ${resMedia.value.codeBug.symptom}`, {
        codeBug: resMedia.value.codeBug,
      });
    }
    if (resMedia && resMedia.value && resMedia.value.candidateUnfit) {
      return blockedResult(
        "parallel-assets",
        "candidate_unfit",
        `Визуальный материал не прошёл проверку (candidate_unfit): ${resMedia.value.summary}`,
      );
    }

    // Шаг 3b (Parallel Research & Script): запускаем только после зелёного Media Gate,
    // чтобы Scriptwriter опирался на реально найденные фото и подтверждённый visual-material.json.
    const fanoutResults = await parallel([
      // Поток A: Researcher (источники, HTML/Perplexity, factcheck) — владеет только operator-research/sources и factcheck/source-verification
      () =>
        runRole(
          "light",
          "assets:researcher",
          [
            "Правила этапа: [EDIT-01](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-01), [PROV-02](../../docs/instructions/providers-and-payloads.md#prov-02).",
            `Роль: Fact & Source Researcher. Рабочий каталог: ${creativeRoot}. Дата: ${date}. Тип: ${arch.planType}.`,
            `Контракт выпуска: прочитай ${briefPath}.`,
            COMMON_RULES,
            "",
            "ЗОНА ВЛАДЕНИЯ (трогай ТОЛЬКО эти пути, чтобы не конфликтовать с Scriptwriter):",
            `- ${dailyDir}/operator-research/sources/`,
            `- ${arch.planType === "creative" ? `${workDir}/evidence/sources/` : `${runDir}/evidence/`}`,
            `- ${arch.planType === "creative" ? `${workDir}/factcheck.md и ${workDir}/source.json` : `${dailyDir}/operator-research/sources-index.json`}`,
            "",
            "Задача:",
            "1. Скачай и сохрани первичные HTML-страницы источников из брифа (если PDF > 5 МБ или 403/404 — используй Airouter Perplexity для поиска доступных авторитетных HTML-источников).",
            "2. Подготовь factcheck.md / список фактов по EDIT-01; shots.json, rights.json, script.json и scripts/*.mjs вне зоны владения (ORCH-01).",
            "3. Верни результат через bb_workflow_result.",
          ].join("\n"),
          { phase: "Parallel Asset Production", schema: researchSchema },
        ),

      // Поток B: Scriptwriter (Codex 6.1 Sol -> Antigravity Sonnet 5.5 — сценарий и упаковка под реальные фото)
      () =>
        arch.scriptAlreadyReady
          ? Promise.resolve({
              value: { ok: true, scriptPresent: true, summary: "script.json уже подтверждён на диске" },
              selected: { provider: "cache", model: "disk", family: "cache" },
            })
          : runRole(
              "worker",
              "assets:scriptwriter",
              [
                `Роль: Scriptwriter & Packaging Author. Рабочий каталог: ${creativeRoot}. Дата: ${date}. Тип: ${arch.planType}.`,
                `Контракт выпуска: прочитай ${briefPath} и уже подтверждённый ${runDir}/visual-material.json (пиши сценарий с опорой на реально найденные фото, без упоминания кадров, которых нет).`,
                COMMON_RULES,
                "",
                "ЗОНА ВЛАДЕНИЯ (трогай ТОЛЬКО сценарий и упаковку):",
                `- ${arch.planType === "creative" ? `${workDir}/script.json, ${workDir}/publish.json, ${workDir}/caption-groups.json, ${workDir}/pipeline.json, ${workDir}/auto-prepared.json, ${runDir}/script.json; script-review.json, script-review-binding.json и новые creative-draft-audits/* только через штатный аудит` : `${runDir}/script.json`}`,
                "",
                "Задача:",
                "1. Подготовь script.json по episode-brief.json, visual-material.json, [EDIT-01](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-01), [EDIT-02](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-02), [EDIT-03](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-03), [EDIT-04](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-04), [EDIT-05](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-05) и [PACK-01](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-01), [PACK-02](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-02), [PACK-03](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-03).",
                `2. Для plan.type === "creative" из cwd ${creativeRoot} выполни node --env-file-if-exists=${shortsRoot}/.env --env-file-if-exists=${creativeRoot}/../otgolosok/.env scripts/build-for-slot.mjs ${dailyDir}/plan.json --prepare-creative-script (старые записи ${workDir}/creative-draft-audits/ неизменяемы), чтобы появились ${workDir}/script.json, ${workDir}/auto-prepared.json и симлинк ${runDir}/script.json -> ${workDir}/script.json.`,
                "3. media/, rights.json, shots.json, source.json, factcheck.md и scripts/*.mjs вне зоны владения; codeBug передай по ORCH-01. Верни результат через bb_workflow_result.",
              ].join("\n"),
              { phase: "Parallel Asset Production", schema: scriptSchema },
            ),
    ]);

    const [resResearch, resScript] = fanoutResults;
    const bugFromFanout =
      [resResearch, resScript]
        .map((r) => r && r.value && r.value.codeBug)
        .find((b) => hasRealCodeBug(b)) || null;

    if (bugFromFanout) {
      return blockedResult("parallel-assets", "code_bug", `Баг конвейера на Parallel Asset Production: ${bugFromFanout.symptom}`, {
        codeBug: bugFromFanout,
      });
    }
  } else {
    log("Assets and script already verified on disk; skipping Parallel Asset Production fan-out.");
  }

  const assetsVerifyRun = await runRole(
    "light",
    "assets:verify-disk",
    [
      "Правила этапа: [STATE-02](../../docs/instructions/episode-state.md#state-02), [VERIFY-01](../../docs/instructions/verification.md#verify-01).",
      `Независимая сверка ассетов после Parallel Asset Production в ${creativeRoot} для ${date} (тип ${arch.planType}).`,
      COMMON_RULES,
      "",
      arch.planType === "creative"
        ? `1. Проверь на диске ${dailyDir}/plan.json (type === "creative"), ${runDir}/visual-material.json (ok===true, covered>=3, result.score>=7, result.distinctSubjects>=3; поля score/distinctSubjects лежат в result, верхнеуровневые дубли не требуются), ${runDir}/script.json, ${workDir}/script.json, ${workDir}/auto-prepared.json и ${workDir}/script-review.json.`
        : `1. Проверь на диске ${dailyDir}/plan.json (type === "normal"), ${runDir}/visual-material.json (ok===true, covered>=3, result.score>=7, result.distinctSubjects>=3; поля score/distinctSubjects лежат в result, верхнеуровневые дубли не требуются) и ${runDir}/script.json. Для normal каталог ${workDir}/ не требуется по STATE-02.`,
      arch.planType === "creative"
        ? `2. Запусти детерминированный pre-gate: node scripts/episode-pregate.mjs ${workDir} --mode creative --allow-missing-preproduction-input (учти: shots.json собирается на следующем шаге Phase 4 early:attempt-1, поэтому единственный блокер MISSING_FILE для shots.json отражай в pregateOk=false и blockers, но НЕ снижай из-за него verified, если все 6 файлов из п.1, media/, rights.json, source.json, factcheck.md и проверки script.json/caption-groups.json без блокеров).`
        : `2. Запусти детерминированный pre-gate: node scripts/episode-pregate.mjs ${runDir} --mode normal --allow-missing-preproduction-input`,
      "3. Верни точный статус (verified, visualMaterialOk, scriptPresent, pregateOk, blockers) через bb_workflow_result.",
    ].join("\n"),
    {
      phase: "Parallel Asset Production",
      schema: verifyAssetsSchema,
      preferAlternate: true,
    },
  );
  const assetsVerify = assetsVerifyRun.value;

  if (!assetsVerify.verified || !assetsVerify.visualMaterialOk || !assetsVerify.scriptPresent) {
    return blockedResult(
      "parallel-assets",
      "editorial_blocker",
      `Parallel Asset Production не прошёл проверку на диске: ${assetsVerify.reason}`,
    );
  }

  // ==================== PHASE 4: PRE-GATE & CROSS-FAMILY REVIEW ====================
  phase("Pre-Gate & Cross-Family Review");

  const earlySchema = {
    type: "object",
    required: ["earlyOk", "pregateOk", "passedStages", "failedStages", "summary"],
    additionalProperties: false,
    properties: {
      earlyOk: { type: "boolean" },
      pregateOk: { type: "boolean" },
      passedStages: { type: "array", items: { type: "string" } },
      failedStages: { type: "array", items: { type: "string" } },
      correctionsSummary: { type: "string", nullable: true },
      candidateUnfit: { type: "boolean" },
      codeBug: codeBugSchema,
      summary: { type: "string" },
    },
  };

  const reviewEarlySchema = {
    type: "object",
    required: ["verified", "earlyOk", "scriptsClean", "failedStages", "blockingFindings", "reason"],
    additionalProperties: false,
    properties: {
      verified: { type: "boolean" },
      earlyOk: { type: "boolean" },
      scriptsClean: { type: "boolean" },
      failedStages: { type: "array", items: { type: "string" } },
      blockingFindings: { type: "array", items: { type: "string" } },
      reason: { type: "string" },
    },
  };

  let earlyPassed = false;
  let lastEarly = null;
  let lastEarlyReview = null;

  for (let attempt = 1; attempt <= maxEarlyAttempts; attempt += 1) {
    const onlyVisualLeft =
      lastEarlyReview &&
      lastEarlyReview.failedStages.length > 0 &&
      lastEarlyReview.failedStages.every((s) => s === "raw-photo" || s === "composed-frame");

    let role = attempt === 1 && lastEarlyReview === null && args.earlyStartRole === "visual" ? "visual" : "worker";
    if (onlyVisualLeft) {
      role = "visual";
    } else if (attempt === maxEarlyAttempts && attempt > 1) {
      role = "architect";
    }

    const prevFeedback = lastEarlyReview
      ? [
          `Попытка ${attempt} из ${maxEarlyAttempts}.`,
          `Предыдущий ревьювер выявил failedStages=${JSON.stringify(lastEarlyReview.failedStages)}.`,
          `Исчерпывающий пакет замечаний для пакетного исправления: ${JSON.stringify(lastEarlyReview.blockingFindings)} (${lastEarlyReview.reason})`,
          "Исправления и сохранение валидного кэша: [ORCH-02](../../docs/instructions/orchestration.md#orch-02), [STATE-04](../../docs/instructions/episode-state.md#state-04).",
        ].join("\n")
      : `Попытка 1 из ${maxEarlyAttempts}: свяжи артефакты (shots.json, preproduction-input.json, source-verification.json), пройди детерминированный pre-gate и запусти --phase early.`;

    const targetDir = arch.planType === "creative" ? workDir : runDir;
    const earlyRun = await runRole(
      role,
      `early:attempt-${attempt}-${role}`,
      [
        `Рабочий каталог: ${creativeRoot}. Выпуск: ${date}. Тип: ${arch.planType}. targetDir: ${targetDir}.`,
        "Правила этапа: [ORCH-02](../../docs/instructions/orchestration.md#orch-02), [STATE-03](../../docs/instructions/episode-state.md#state-03), [STATE-04](../../docs/instructions/episode-state.md#state-04), [VERIFY-01](../../docs/instructions/verification.md#verify-01).",
        COMMON_RULES,
        "",
        prevFeedback,
        "",
        "Порядок работы по [VERIFY-01](../../docs/instructions/verification.md#verify-01):",
        `1. Убедись, что LaunchAgent ${launchLabel} остановлен (launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/${launchLabel}.plist 2>/dev/null || true).`,
        `2. Проверь ${targetDir}/preproduction-early.json по VERIFY-01 и STATE-04: при валидном проходе text/packaging/raw-photo/composed-frame прогони pre-gate и верни earlyOk: true; иначе обработай error.corrections по ORCH-02, включая evidence/sources/ и SHA-привязки. Для composed-frame осмотри кадры из preproduction-normal/*/preview.json.`,
        `3. Собери/исправь пакет в data/daily/${date}/ и data/work/auto-${date}/ по [STATE-02](../../docs/instructions/episode-state.md#state-02), [STATE-03](../../docs/instructions/episode-state.md#state-03), соблюдая [ORCH-01](../../docs/instructions/orchestration.md#orch-01).`,
        "4. Запусти pre-gate по VERIFY-01:",
        `   node scripts/episode-pregate.mjs ${targetDir} --mode ${arch.planType}`,
        "   Устрани блокеры и предупреждения SAFE-кадрирования штатного pre-gate по [VERIFY-01](../../docs/instructions/verification.md#verify-01) и [VIS-03](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-03); речь и имена сверяй с [EDIT-01](../../../otgolosok-shorts/assets/promo-review/editorial.md#edit-01), изображения с [VIS-01](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-01), [VIS-02](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-02), [VIS-04](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-04). Перед composed-frame проверь глазами точечные mobile-ui/frame-*.jpg затронутых планов/границ и лишь необходимые mobile-ui/sheet-*.jpg: на shot-0 (0–3 с) верх значимого объекта не должен заходить под верхнюю маску Shorts, а на всех планах предмет должен оставаться левее правой маски кнопок Shorts (X ≤ 78% с учётом scaleTo).",
        "   Компактный осмотр по [PROV-01](../../docs/instructions/providers-and-payloads.md#prov-01): не загружай в одну сессию несколько полных наборов mobile-ui/sheet-*.jpg разных итераций, особенно в Codex через airouter-pool. Один набор занимает около 7–10 МБ в base64; размер JPEG не равен размеру запроса. Удерживай размер полного сериализованного запроса с историей, инструкциями, tools, результатами и base64 ниже рабочего предела 9 000 000 байт с запасом на добавки клиента; абсолютный предел 10 000 000 байт. Если размер нельзя проверить или обеспечить, не отправляй; после 413 сначала уменьши тело, неизменённый запрос не повторяй.",
        `5. После зелёного pre-gate запусти штатную команду; бюджет и основания повтора определяет [ORCH-02](../../docs/instructions/orchestration.md#orch-02):`,
        arch.planType === "creative"
          ? `   node --env-file-if-exists=${shortsRoot}/.env --env-file-if-exists=${creativeRoot}/../otgolosok/.env scripts/preproduction-review.mjs ${workDir} --phase early`
          : `   node --env-file-if-exists=${shortsRoot}/.env --env-file-if-exists=${creativeRoot}/../otgolosok/.env scripts/normal-preproduction.mjs ${date} --phase early`,
        "6. Бюджет прогонов и инфраструктурный повтор — строго [ORCH-02](../../docs/instructions/orchestration.md#orch-02). Баг скрипта передай через codeBug по ORCH-01; непригодность кандидата отрази в candidateUnfit.",
        "7. Верни структурированный отчёт через bb_workflow_result.",
      ].join("\n"),
      {
        phase: "Pre-Gate & Cross-Family Review",
        schema: earlySchema,
      },
    );
    lastEarly = earlyRun.value;

    if (hasRealCodeBug(lastEarly.codeBug)) {
      return blockedResult("early-preproduction", "code_bug", `Баг конвейера на Early Preproduction: ${lastEarly.codeBug.symptom}`, {
        codeBug: lastEarly.codeBug,
      });
    }
    if (lastEarly.candidateUnfit) {
      return blockedResult("early-preproduction", "candidate_unfit", `Кандидат непригоден по визуалу: ${lastEarly.summary}`);
    }

    // Независимый кросс-семейный Reviewer (исключаем семью исполнителя!)
    const reviewRun = await runRole(
      "reviewer",
      `early:cross-family-review-${attempt}`,
      [
        `Роль: Independent Cross-Family Reviewer по [VERIFY-01](../../docs/instructions/verification.md#verify-01). Рабочий каталог: ${creativeRoot}. Выпуск: ${date} (${arch.planType}).`,
        COMMON_RULES,
        "",
        "Проверь НАПРЯМУЮ НА ДИСКЕ:",
        `1. Запусти node scripts/episode-pregate.mjs ${targetDir} --mode ${arch.planType} и убедись, что детерминированный pre-gate зелёный (0 блокеров).`,
        `2. Проверь ${targetDir}/preproduction-early.json по [VERIFY-01](../../docs/instructions/verification.md#verify-01): строгие text/packaging/raw-photo, штатный composed-frame ownerWaiver и его квитанции.`,
        `3. Проверь git -C ${creativeRoot} diff -- scripts/ по [ORCH-01](../../docs/instructions/orchestration.md#orch-01), установи scriptsClean с учётом авторства и выпуска ${date}.`,
        "4. При отказе заполни blockingFindings (файлы/шоты/строки) по [ORCH-02](../../docs/instructions/orchestration.md#orch-02).",
        `Отчёт исполнителя: ${JSON.stringify(lastEarly)}`,
      ].join("\n"),
      {
        phase: "Pre-Gate & Cross-Family Review",
        schema: reviewEarlySchema,
        excludeFamily: earlyRun.selected.family,
      },
    );
    lastEarlyReview = reviewRun.value;

    if (lastEarlyReview.verified && lastEarlyReview.earlyOk && lastEarlyReview.scriptsClean) {
      earlyPassed = true;
      break;
    }
    log(
      `Early attempt ${attempt} not green: failed=${JSON.stringify(lastEarlyReview.failedStages)}, scriptsClean=${lastEarlyReview.scriptsClean} (${lastEarlyReview.reason})`,
    );
  }

  if (!earlyPassed) {
    const bClass = lastEarlyReview && !lastEarlyReview.scriptsClean ? "code_bug" : "editorial_blocker";
    return blockedResult(
      "early-preproduction",
      bClass,
      `Early Preproduction не прошёл за ${maxEarlyAttempts} попыток: ${lastEarlyReview ? lastEarlyReview.reason : "unknown"}`,
    );
  }

  // ==================== PHASE 5: LOCKED RENDER & AUDIT ====================
  phase("Locked Render & Audit");

  const phase2Schema = {
    type: "object",
    required: ["ok", "measuredOk", "promoReviewReady", "audioQcOk", "blockClass", "summary"],
    additionalProperties: false,
    properties: {
      ok: { type: "boolean" },
      measuredOk: { type: "boolean" },
      promoReviewReady: { type: "boolean" },
      audioQcOk: { type: "boolean" },
      blockClass: {
        enum: ["none", "code_bug", "infra", "editorial_blocker", "audio_defect"],
      },
      codeBug: codeBugSchema,
      videoPath: { type: "string", nullable: true },
      videoSha256: { type: "string", nullable: true },
      coverPath: { type: "string", nullable: true },
      durableStatus: { type: "string", nullable: true },
      errorSummary: { type: "string", nullable: true },
      summary: { type: "string" },
    },
  };

  const phase2Prompt = [
    `Рабочий каталог: ${creativeRoot}. Выпуск: ${date}. Тип: ${arch.planType}. runDir: ${runDir}. workDir: ${workDir}.`,
    "Ранний допуск (preproduction-early.json) и детерминированный pre-gate УЖЕ ПРОЙДЕНЫ.",
    COMMON_RULES,
    "",
    "Правила Locked Render: [STATE-03](../../docs/instructions/episode-state.md#state-03), [STATE-04](../../docs/instructions/episode-state.md#state-04), [ORCH-01](../../docs/instructions/orchestration.md#orch-01), [AUDIO-01](../../../otgolosok-shorts/assets/promo-review/audio.md#audio-01), [AUDIO-02](../../../otgolosok-shorts/assets/promo-review/audio.md#audio-02), [VIS-01](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-01), [VIS-02](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-02), [VIS-03](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-03), [VIS-04](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-04), [VIS-05](../../../otgolosok-shorts/assets/promo-review/visual.md#vis-05), [PACK-01](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-01), [PACK-02](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-02), [PACK-03](../../../otgolosok-shorts/assets/promo-review/packaging.md#pack-03), [VERIFY-01](../../docs/instructions/verification.md#verify-01), [VERIFY-02](../../docs/instructions/verification.md#verify-02), [VERIFY-03](../../docs/instructions/verification.md#verify-03).",
    "- При отказе финального аудита (включая BROWSER_ENVIRONMENT_UNAVAILABLE) верни blockClass (code_bug / infra / audio_defect / editorial_blocker) и codeBug по ORCH-01 и STATE-04.",
    "",
    "Задача Locked Render & Audit (без публикации на YouTube!):",
    arch.planType === "creative"
      ? `1. Запусти сборку через штатный scripts/build-for-slot.mjs ${dailyDir}/plan.json (или scripts/pipeline.mjs ${workDir} --replace-composition + creativeReview): озвучка по AUDIO-01/AUDIO-02, ${workDir}/preproduction-measured.json (ok: true), полный рендер ${workDir}/hype.mp4 (1080x1920, >45 с, финал по PACK-02) + обложки cover.jpg/cover.png, финальный аудит ${workDir}/creative-review.json (verdict === "ready", допуск по VERIFY-01, все checks passed) и ${workDir}/creative-final-audio-qc.json (ok: true), запись ${dailyDir}/built.json (local-only).`
      : `1. Синхронизируй чекпойнты prepare/script с актуальными файлами и собери выпуск: озвучка по AUDIO-01/AUDIO-02, preproduction-measured (--phase measured), полный рендер ${runDir}/promo-video.mp4 (1080x1920) + обложка youtube-cover.jpg, финальный аудит ${runDir}/promo-review.json (verdict === "ready", допуск по VERIFY-01) и ${dailyDir}/audio-qc.json (ok: true).`,
    "2. При исчерпании квоты применяй [PROV-01](../../docs/instructions/providers-and-payloads.md#prov-01); сохраняй уже озвученные клипы по [STATE-04](../../docs/instructions/episode-state.md#state-04).",
    `3. После успешной локальной сборки прогони финальную сверку Pi Durable (npm run video:durable -- ${date}) без публикации, чтобы зафиксировать ${dailyDir}/durable/status.json -> approved.`,
    "4. Верни структурированный отчёт через bb_workflow_result (обязательно videoPath, videoSha256, coverPath, durableStatus, blockClass).",
  ].join("\n");

  let phase2Run = await runRole("worker", "phase2:locked-render-and-audit", phase2Prompt, {
    phase: "Locked Render & Audit",
    schema: phase2Schema,
  });
  phase2 = phase2Run.value;

  if (hasRealCodeBug(phase2.codeBug) || phase2.blockClass === "code_bug") {
    return blockedResult("locked-render", "code_bug", `Баг конвейера на Locked Render: ${(hasRealCodeBug(phase2.codeBug) && phase2.codeBug.symptom) || phase2.errorSummary || phase2.summary}`, {
      codeBug: hasRealCodeBug(phase2.codeBug) ? phase2.codeBug : null,
      videoPath: phase2.videoPath,
      videoSha256: phase2.videoSha256,
      coverPath: phase2.coverPath,
      durableStatus: phase2.durableStatus,
    });
  }

  if (phase2.blockClass === "infra") {
    return blockedResult("locked-render", "infra", `Инфраструктурный блокер на Locked Render: ${phase2.errorSummary || phase2.summary}`, {
      videoPath: phase2.videoPath,
      videoSha256: phase2.videoSha256,
      coverPath: phase2.coverPath,
      durableStatus: phase2.durableStatus,
    });
  }

  // Эскалируем на architect только при audio_defect или локальной проблеме рендера/аудита (без сброса контента и без правок кода)
  if (!phase2.ok || !phase2.measuredOk || !phase2.promoReviewReady || !phase2.audioQcOk) {
    log(`Locked Render failed (${phase2.blockClass}: ${phase2.errorSummary || phase2.summary}); escalating once to architect`);
    phase2Run = await runRole(
      "architect",
      "phase2:architect-triage",
      [
        phase2Prompt,
        "",
        `Предыдущая попытка Locked Render завершилась с проблемой: ${JSON.stringify(phase2)}`,
        "Диагностируй причину (переозвучка проблемной реплики при audio_defect, ре-рендер или точный codeBug/editorial_blocker) по AUDIO-01, ORCH-01 и STATE-04.",
      ].join("\n"),
      {
        phase: "Locked Render & Audit",
        schema: phase2Schema,
      },
    );
    phase2 = phase2Run.value;

    if (hasRealCodeBug(phase2.codeBug) || phase2.blockClass === "code_bug") {
      return blockedResult("locked-render", "code_bug", `Баг конвейера выявлен архитектором: ${(hasRealCodeBug(phase2.codeBug) && phase2.codeBug.symptom) || phase2.errorSummary || phase2.summary}`, {
        codeBug: hasRealCodeBug(phase2.codeBug) ? phase2.codeBug : null,
        videoPath: phase2.videoPath,
        videoSha256: phase2.videoSha256,
        coverPath: phase2.coverPath,
        durableStatus: phase2.durableStatus,
      });
    }
  }
}

// ==================== PHASE 6: FINAL GATE ====================
phase("Final Gate");

const finalGateSchema = {
  type: "object",
  required: ["approved", "summary"],
  additionalProperties: false,
  properties: {
    approved: { type: "boolean" },
    videoPath: { type: "string", nullable: true },
    videoSha256: { type: "string", nullable: true },
    coverPath: { type: "string", nullable: true },
    durableStatus: { type: "string", nullable: true },
    checksSummary: { type: "string", nullable: true },
    issues: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
};

const finalGateRun = await runRole(
  "light",
  "final-gate:independent-verify",
  [
    `Независимая финальная верификация выпуска ${date} в ${creativeRoot}.`,
    "Правила этапа: [VERIFY-01](../../docs/instructions/verification.md#verify-01), [VERIFY-02](../../docs/instructions/verification.md#verify-02), [AUDIO-01](../../../otgolosok-shorts/assets/promo-review/audio.md#audio-01), [ORCH-01](../../docs/instructions/orchestration.md#orch-01).",
    COMMON_RULES,
    "",
    "Проверь всё НАПРЯМУЮ НА ДИСКЕ:",
    `1. Прочитай plan.type в ${dailyDir}/plan.json:`,
    `   - normal: видео ${runDir}/promo-video.mp4, микс ${runDir}/mix.wav, обложка ${runDir}/youtube-cover.jpg, аудит ${runDir}/promo-review.json, preproduction ${runDir}/preproduction-early.json и ${runDir}/preproduction-measured.json, audio QC ${dailyDir}/audio-qc.json.`,
    `   - creative: видео ${workDir}/hype.mp4, микс ${workDir}/mix.wav, обложка ${workDir}/cover.jpg, аудит ${workDir}/creative-review.json (review.verdict === "ready"), preproduction ${workDir}/preproduction-early.json и ${workDir}/preproduction-measured.json, audio QC ${workDir}/creative-final-audio-qc.json.`,
    `2. Посчитай shasum -a 256 для видео и микса. Сверь точное совпадение SHA-256 с ${dailyDir}/built.json, финальным ревью и audio-qc. Для проверки декодирования MP4 (VERIFY-02) используй PATH="${creativeRoot}/data/tools/bin:$PATH" ffprobe (как в scripts/toolchain.mjs), проверив h264 1080x1920, аудиодорожку и длительность.`,
    "3. Проверь финальный аудит по [VERIFY-01](../../docs/instructions/verification.md#verify-01), [VERIFY-02](../../docs/instructions/verification.md#verify-02), [VERIFY-03](../../docs/instructions/verification.md#verify-03): verdict === \"ready\", все checks passed.",
    "4. Проверь preproduction-early.json (ok: true), preproduction-measured.json (ok: true), audio-qc (ok: true).",
    `5. Проверь озвучку по [AUDIO-01](../../../otgolosok-shorts/assets/promo-review/audio.md#audio-01): для normal проверь ${runDir}/promo-voice-v4.json (provider/model/voiceId), ${runDir}/preproduction-audio-binding.json (audioSha256 совпадает с shasum -a 256 ${runDir}/voice.wav) и независимую прослушку ${dailyDir}/audio-qc.json (ok: true, inputSha256 совпадает с ${runDir}/mix.wav; поле promo-review.json scope.audio === "transcribed_not_listened" штатное, так как прослушку выполняет audio-qc.json).`,
    `6. Проверь ${dailyDir}/durable/status.json === "approved" и ОТСУТСТВИЕ ${dailyDir}/youtube-publish.json.`,
    `7. Проверь git -C ${creativeRoot} diff -- scripts/ по [ORCH-01](../../docs/instructions/orchestration.md#orch-01), с учётом авторства и выпуска ${date}.`,
    "8. Верни фактические videoPath, videoSha256, coverPath и durableStatus через bb_workflow_result.",
    `Отчёт Фазы 5: ${JSON.stringify(phase2)}`,
  ].join("\n"),
  {
    phase: "Final Gate",
    schema: finalGateSchema,
    preferAlternate: true,
  },
);
const finalGate = finalGateRun.value;

if (!finalGate.approved) {
  return blockedResult(
    "final-gate",
    phase2.blockClass && phase2.blockClass !== "none" ? phase2.blockClass : "editorial_blocker",
    `Финальная сверка выявила проблемы: ${(finalGate.issues || []).join("; ") || finalGate.summary}`,
    {
      videoPath: finalGate.videoPath || phase2.videoPath || null,
      videoSha256: finalGate.videoSha256 || phase2.videoSha256 || null,
      coverPath: finalGate.coverPath || phase2.coverPath || null,
      durableStatus: finalGate.durableStatus || phase2.durableStatus || null,
    },
  );
}

if (!publishScheduled) {
  return {
    status: "approved",
    date,
    stage: "final-gate",
    blockClass: "none",
    codeBug: null,
    summary: finalGate.summary,
    videoPath: finalGate.videoPath || `${runDir}/promo-video.mp4`,
    videoSha256: finalGate.videoSha256 || phase2.videoSha256 || null,
    coverPath: finalGate.coverPath || `${runDir}/youtube-cover.jpg`,
    durableStatus: finalGate.durableStatus || "approved",
    youtubeVideoId: null,
    youtubeUrl: null,
    publishAt: null,
    youtubePublishReceipt: null,
    modelAudit,
  };
}

// ==================== PHASE 7: SCHEDULED YOUTUBE PUBLISH ====================
phase("Scheduled YouTube Publish");

const publishSchema = {
  type: "object",
  required: ["ok", "summary"],
  additionalProperties: false,
  properties: {
    ok: { type: "boolean" },
    videoId: { type: "string", nullable: true },
    url: { type: "string", nullable: true },
    publishAt: { type: "string", nullable: true },
    privacyStatus: { type: "string", nullable: true },
    processingStatus: { type: "string", nullable: true },
    receiptPath: { type: "string", nullable: true },
    errorSummary: { type: "string", nullable: true },
    summary: { type: "string" },
  },
};

const verifyPublishSchema = {
  type: "object",
  required: ["verified", "summary"],
  additionalProperties: false,
  properties: {
    verified: { type: "boolean" },
    videoId: { type: "string", nullable: true },
    url: { type: "string", nullable: true },
    publishAt: { type: "string", nullable: true },
    receiptPath: { type: "string", nullable: true },
    issues: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
};

const publishTargetInstruction = explicitPublishAt
  ? `Используй явно переданное время отложенной публикации: ${explicitPublishAt}.`
  : `Прочитай время слота slotAt из ${dailyDir}/plan.json (обычно 17:30Z для Пн–Чт = 20:30 МСК или 18:30Z для Пт–Вс = 21:30 МСК).`;

const publishPrompt = [
  COMMON_RULES,
  "Применяй [PUB-01](../../docs/instructions/publication.md#pub-01), [PUB-02](../../docs/instructions/publication.md#pub-02), [ENG-02](../../docs/instructions/engineering.md#eng-02) и [VERIFY-01](../../docs/instructions/verification.md#verify-01), [VERIFY-02](../../docs/instructions/verification.md#verify-02).",
  `Рабочий каталог: ${creativeRoot}. Целевая дата выпуска (МСК): ${date}.`,
  "Final Gate ПРОЙДЕН (durable/status.json === approved). Режим private + publishAt по [PUB-01](../../docs/instructions/publication.md#pub-01).",
  "СТРОГИЕ ПРАВИЛА ЭТАПА ПУБЛИКАЦИИ:",
  "- Режим и полномочия публикации: [PUB-01](../../docs/instructions/publication.md#pub-01); используй --publish-at из контракта слота.",
  "- Секреты: [ENG-02](../../docs/instructions/engineering.md#eng-02).",
  "- Квитанции: [VERIFY-01](../../docs/instructions/verification.md#verify-01). При наличии videoId в state.sqlite или upload.json сначала проверь существующую загрузку.",
  "",
  "Порядок работы:",
  `1. ${publishTargetInstruction} Убедись, что выбранный publishAt строго в будущем (Date.parse(publishAt) > Date.now()); если время слота уже прошло — НЕ публикуй немедленно, верни ok: false с явным блокером.`,
  `2. Проверь plan.type в ${dailyDir}/plan.json:`,
  `   - Для plan.type === "normal": node --env-file-if-exists=${shortsRoot}/.env --env-file-if-exists=${creativeRoot}/../otgolosok/.env scripts/publish-daily.mjs ${date} --publish-at <publishAt>`,
  `   - Для plan.type === "creative": scripts/publish.mjs с CREATIVE_PLAN_FILE=${dailyDir}/plan.json и аргументами <plan.work> <publishAt> (TOKFILE=${shortsRoot}/data/secrets/youtube-token.json), затем запиши подтверждённую квитанцию ${dailyDir}/youtube-publish.json.`,
  `3. Убедись, что скрипт завершился с кодом 0, подтвердил загрузку, установку обложки после processingStatus === "succeeded", настройки канала (плейлист «Москва», containsSyntheticMedia: false) и записал ${dailyDir}/youtube-publish.json со status === "confirmed".`,
  "4. Верни структурированный итог через bb_workflow_result.",
].join("\n");

let publishRun = await runRole("worker", "publish:youtube-scheduled", publishPrompt, {
  phase: "Scheduled YouTube Publish",
  schema: publishSchema,
});
let published = publishRun.value;

if (!published.ok || !published.videoId) {
  log(`Scheduled publish failed on worker (${published.errorSummary || published.summary}); escalating to architect`);
  publishRun = await runRole(
    "architect",
    "publish:architect-repair",
    [
      publishPrompt,
      "",
      `Предыдущая попытка отложенной публикации завершилась ошибкой: ${JSON.stringify(published)}`,
      "Диагностируй причину (проверь state.sqlite, upload.json, youtube-publish.json и список загрузок канала, чтобы исключить дубль на YouTube). Если блокер требует участия владельца (протух refresh_token или время слота уже прошло), верни ok: false без обходов.",
    ].join("\n"),
    {
      phase: "Scheduled YouTube Publish",
      schema: publishSchema,
    },
  );
  published = publishRun.value;
}

const publishVerifyRun = await runRole(
  "light",
  "publish:verify-readback",
  [
    `Независимая кросс-семейная проверка отложенной публикации на YouTube для ${date} в ${creativeRoot}.`,
    COMMON_RULES,
    "Применяй [PUB-01](../../docs/instructions/publication.md#pub-01), [PUB-02](../../docs/instructions/publication.md#pub-02) и [VERIFY-01](../../docs/instructions/verification.md#verify-01), [VERIFY-02](../../docs/instructions/verification.md#verify-02).",
    "Проверь НАПРЯМУЮ НА ДИСКЕ:",
    `1. Существует ли ${dailyDir}/youtube-publish.json со status === "confirmed" и channel.id === "UC6iI4xswk8MOTld9b1mL4GQ".`,
    `2. Совпадает ли videoSha256 в youtube-publish.json с фактическим shasum -a 256 ${finalGate.videoPath || `${runDir}/promo-video.mp4`}.`,
    "3. Проверь поля remote и settings в youtube-publish.json: remote.status.privacyStatus === \"private\", remote.status.publishAt задано и совпадает с requestedPublishAt, remote.processingDetails.processingStatus === \"succeeded\", thumbnail.processingStatus === \"succeeded\" и thumbnail.thumbnailSetAt не пустой, settings.playlistTitle === \"Москва\", settings.containsSyntheticMedia === false.",
    `Отчёт публикации: ${JSON.stringify(published)}`,
  ].join("\n"),
  {
    phase: "Scheduled YouTube Publish",
    schema: verifyPublishSchema,
    excludeFamily: publishRun.selected.family,
  },
);
const publishVerify = publishVerifyRun.value;

if (!published.ok || !publishVerify.verified) {
  return blockedResult(
    "scheduled-publish",
    "publish_blocker",
    `Отложенная публикация на YouTube не подтверждена: ${(publishVerify.issues || []).join("; ") || published.errorSummary || publishVerify.summary}`,
    {
      videoPath: finalGate.videoPath || `${runDir}/promo-video.mp4`,
      videoSha256: finalGate.videoSha256 || phase2.videoSha256 || null,
      coverPath: finalGate.coverPath || `${runDir}/youtube-cover.jpg`,
      durableStatus: finalGate.durableStatus || "approved",
      youtubeVideoId: publishVerify.videoId || published.videoId || null,
      youtubeUrl: publishVerify.url || published.url || null,
      publishAt: publishVerify.publishAt || published.publishAt || null,
      youtubePublishReceipt: publishVerify.receiptPath || published.receiptPath || null,
    },
  );
}

return {
  status: "published",
  date,
  stage: "scheduled-publish",
  blockClass: "none",
  codeBug: null,
  summary: publishVerify.summary,
  videoPath: finalGate.videoPath || `${runDir}/promo-video.mp4`,
  videoSha256: finalGate.videoSha256 || phase2.videoSha256 || null,
  coverPath: finalGate.coverPath || `${runDir}/youtube-cover.jpg`,
  durableStatus: finalGate.durableStatus || "approved",
  youtubeVideoId: publishVerify.videoId || published.videoId || null,
  youtubeUrl: publishVerify.url || published.url || null,
  publishAt: publishVerify.publishAt || published.publishAt || null,
  youtubePublishReceipt: publishVerify.receiptPath || published.receiptPath || `${dailyDir}/youtube-publish.json`,
  modelAudit,
};
