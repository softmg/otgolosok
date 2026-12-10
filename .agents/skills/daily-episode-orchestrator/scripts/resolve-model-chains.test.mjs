import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_ROLE_CHAINS,
  EXCLUDED_PROVIDERS,
  assessCodexPoolHealth,
  buildModelChains,
  inferModelFamily,
} from "./resolve-model-chains.mjs";

const SAMPLE_PROVIDERS = [
  {
    id: "codex",
    available: true,
    reasoningLevels: [{ id: "low" }, { id: "medium" }, { id: "high" }, { id: "xhigh" }],
  },
  {
    id: "claude-code",
    available: true,
    reasoningLevels: [{ id: "low" }, { id: "medium" }, { id: "high" }],
  },
  {
    id: "acp-antigravity",
    available: true,
    reasoningLevels: [{ id: "low" }, { id: "medium" }, { id: "high" }, { id: "xhigh" }],
  },
  {
    id: "acp-opencode",
    available: true,
    reasoningLevels: [{ id: "low" }, { id: "medium" }, { id: "high" }],
  },
  {
    id: "acp-grok",
    available: true,
    reasoningLevels: [{ id: "medium" }, { id: "high" }],
  },
];

const SAMPLE_MODELS = {
  codex: [
    { id: "gpt-6-astra", defaultReasoningEffort: "low", supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }, { reasoningEffort: "high" }] },
    { id: "gpt-6.1-sol", defaultReasoningEffort: "low", supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }, { reasoningEffort: "high" }] },
    { id: "gpt-6.1-terra", defaultReasoningEffort: "low", supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }, { reasoningEffort: "high" }] },
    { id: "gpt-6-luna", defaultReasoningEffort: "medium", supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }, { reasoningEffort: "high" }] },
  ],
  "claude-code": [
    { id: "claude-opus-5-5", defaultReasoningEffort: "high", supportedReasoningEfforts: [{ reasoningEffort: "high" }] },
    { id: "claude-sonnet-5-5", defaultReasoningEffort: "high", supportedReasoningEfforts: [{ reasoningEffort: "high" }] },
  ],
  "acp-antigravity": [
    { id: "gemini-4-neon", reasoningDiscovery: "known", defaultReasoningEffort: "high", supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }, { reasoningEffort: "high" }, { reasoningEffort: "xhigh" }] },
    { id: "gemini-4-hydrogen", reasoningDiscovery: "known", defaultReasoningEffort: "high", supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }, { reasoningEffort: "high" }, { reasoningEffort: "xhigh" }] },
    { id: "claude-opus-5-5", reasoningDiscovery: "unknown", defaultReasoningEffort: "medium", supportedReasoningEfforts: [] },
    { id: "claude-sonnet-5-5", reasoningDiscovery: "unknown", defaultReasoningEffort: "medium", supportedReasoningEfforts: [] },
  ],
  "acp-opencode": [
    { id: "opencode/big-pickle", reasoningDiscovery: "known", defaultReasoningEffort: "medium", supportedReasoningEfforts: [] },
    { id: "opencode/deepseek-v4.1-flash-free", reasoningDiscovery: "unknown", defaultReasoningEffort: "medium", supportedReasoningEfforts: [] },
  ],
  "acp-grok": [{ id: "grok-4.7" }],
};

test("happy path: enforces Team Orchestration role priorities, excludes claude-code and grok, tags families", () => {
  const poolStatus = {
    accounts: [
      { provider: "codex", kind: "oauth", enabled: true, status: "ready", limitWindows: [{ slot: "secondary", utilization: 0.18 }] },
      { provider: "codex", kind: "api-key", enabled: true, status: "held", limitWindows: [] },
    ],
  };

  const res = buildModelChains({
    providers: SAMPLE_PROVIDERS,
    modelsByProvider: SAMPLE_MODELS,
    poolStatus,
  });

  assert.equal(res.demotedCodex, false);
  assert.equal(res.warnings.length, 0);

  // light: Gemini Hydrogen first, Codex Luna second
  assert.deepEqual(res.modelChains.light[0], {
    provider: "acp-antigravity",
    model: "gemini-4-hydrogen",
    reasoningLevel: "medium",
    family: "gemini",
  });
  assert.deepEqual(res.modelChains.light[1], {
    provider: "codex",
    model: "gpt-6-luna",
    reasoningLevel: "medium",
    family: "codex",
  });

  // worker: codex/gpt-6.1-sol -> acp-antigravity/claude-sonnet-5-5 -> gemini-4-neon
  assert.deepEqual(res.modelChains.worker[0], {
    provider: "codex",
    model: "gpt-6.1-sol",
    reasoningLevel: "high",
    family: "codex",
  });
  assert.deepEqual(res.modelChains.worker[1], {
    provider: "acp-antigravity",
    model: "claude-sonnet-5-5",
    reasoningLevel: "high",
    family: "claude",
  });

  // visual: Gemini 4 Neon first
  assert.deepEqual(res.modelChains.visual[0], {
    provider: "acp-antigravity",
    model: "gemini-4-neon",
    reasoningLevel: "high",
    family: "gemini",
  });

  // architect & reviewer: codex/gpt-6-astra -> acp-antigravity/gemini-4-neon (high)
  for (const role of ["architect", "reviewer"]) {
    assert.deepEqual(res.modelChains[role][0], {
      provider: "codex",
      model: "gpt-6-astra",
      reasoningLevel: "high",
      family: "codex",
    });
    assert.deepEqual(res.modelChains[role][1], {
      provider: "acp-antigravity",
      model: "gemini-4-neon",
      reasoningLevel: "high",
      family: "gemini",
    });
  }

  for (const list of Object.values(res.modelChains)) {
    assert.ok(list.every((c) => !EXCLUDED_PROVIDERS.includes(c.provider)));
    assert.ok(list.every((c) => c.provider !== "claude-code" && c.provider !== "acp-grok"));
  }
});

test("inferModelFamily classifies providers and models into canonical families", () => {
  assert.equal(inferModelFamily("codex", "gpt-6-astra"), "codex");
  assert.equal(inferModelFamily("acp-antigravity", "gemini-4-neon"), "gemini");
  assert.equal(inferModelFamily("acp-antigravity", "claude-sonnet-5-5"), "claude");
  assert.equal(inferModelFamily("acp-opencode", "opencode/deepseek-v4.1-flash-free"), "deepseek");
  assert.equal(inferModelFamily("acp-opencode", "opencode/big-pickle"), "acp-opencode");
});

test("missing models are skipped cleanly and models with unknown discovery preserve explicit reasoningLevel", () => {
  const partialModels = {
    ...SAMPLE_MODELS,
    codex: SAMPLE_MODELS.codex.filter((m) => m.id !== "gpt-6-astra" && m.id !== "gpt-6.1-sol"),
  };

  const res = buildModelChains({
    providers: SAMPLE_PROVIDERS,
    modelsByProvider: partialModels,
    poolStatus: null,
  });

  assert.equal(res.modelChains.architect[0].provider, "acp-antigravity");
  assert.equal(res.modelChains.architect[0].model, "gemini-4-neon");
  assert.equal(res.modelChains.worker[0].provider, "acp-antigravity");
  assert.equal(res.modelChains.worker[0].model, "claude-sonnet-5-5");
  assert.equal(res.modelChains.worker[0].reasoningLevel, "high");
});

test("exhausted Codex pool demotes codex behind Antigravity/OpenCode across all roles", () => {
  const exhaustedPool = {
    accounts: [
      { provider: "codex", kind: "api-key", enabled: true, status: "held", limitWindows: [] },
      { provider: "codex", kind: "oauth", enabled: true, status: "exhausted", limitWindows: [{ slot: "secondary", utilization: 1.0 }] },
      { provider: "codex", kind: "oauth", enabled: true, status: "ready", limitWindows: [{ slot: "secondary", utilization: 0.96 }] },
      { provider: "codex", kind: "oauth", enabled: true, status: "error", limitWindows: [] },
    ],
  };

  const health = assessCodexPoolHealth(exhaustedPool);
  assert.equal(health.healthy, false);
  assert.equal(health.freshOauthCount, 0);

  const res = buildModelChains({
    providers: SAMPLE_PROVIDERS,
    modelsByProvider: SAMPLE_MODELS,
    poolStatus: exhaustedPool,
  });

  assert.equal(res.demotedCodex, true);
  assert.ok(res.warnings.some((w) => w.includes("Codex pool degraded")));
  for (const role of ["light", "worker", "visual", "architect", "reviewer"]) {
    assert.notEqual(res.modelChains[role][0].provider, "codex", `role ${role} should demote codex`);
  }
  assert.ok(res.modelChains.worker.some((c) => c.provider === "codex"));
});

test("ready api-key alone does not keep codex healthy by default, but opt-in allowApiKeyFallback preserves codex priority", () => {
  const apiKeyOnlyPool = {
    accounts: [
      { provider: "codex", kind: "oauth", enabled: true, status: "exhausted", limitWindows: [{ slot: "secondary", utilization: 1.0 }] },
      { provider: "codex", kind: "oauth", enabled: true, status: "error", limitWindows: [] },
      { provider: "codex", kind: "api-key", enabled: true, status: "ready", limitWindows: [] },
    ],
  };

  const defaultHealth = assessCodexPoolHealth(apiKeyOnlyPool);
  assert.equal(defaultHealth.healthy, false);
  assert.equal(defaultHealth.freshOauthCount, 0);
  assert.equal(defaultHealth.readyApiKeyCount, 1);
  assert.equal(defaultHealth.reason, "codex_oauth_exhausted_only_api_key_ready");

  const defaultRes = buildModelChains({
    providers: SAMPLE_PROVIDERS,
    modelsByProvider: SAMPLE_MODELS,
    poolStatus: apiKeyOnlyPool,
  });
  assert.equal(defaultRes.demotedCodex, true);
  assert.ok(defaultRes.warnings.some((w) => w.includes("codex_oauth_exhausted_only_api_key_ready")));
  assert.equal(defaultRes.modelChains.worker[0].provider, "acp-antigravity");
  assert.equal(defaultRes.modelChains.architect[0].provider, "acp-antigravity");
  assert.equal(defaultRes.modelChains.reviewer[0].provider, "acp-antigravity");
  assert.equal(defaultRes.modelChains.worker.at(-1).provider, "codex");

  const optInHealth = assessCodexPoolHealth(apiKeyOnlyPool, { allowApiKeyFallback: true });
  assert.equal(optInHealth.healthy, true);
  assert.equal(optInHealth.reason, "codex_pool_api_key_fallback_allowed");

  const optInRes = buildModelChains({
    providers: SAMPLE_PROVIDERS,
    modelsByProvider: SAMPLE_MODELS,
    poolStatus: apiKeyOnlyPool,
    allowApiKeyFallback: true,
  });
  assert.equal(optInRes.demotedCodex, false);
  assert.equal(optInRes.modelChains.worker[0].provider, "codex");
  assert.equal(optInRes.modelChains.architect[0].provider, "codex");
});

test("ready oauth account with rejected 5h primary window is not counted as fresh", () => {
  const primaryBlockedPool = {
    accounts: [
      {
        provider: "codex",
        kind: "oauth",
        enabled: true,
        status: "ready",
        limitWindows: [
          { slot: "primary", utilization: 1.0, status: "rejected" },
          { slot: "secondary", utilization: 0.16, status: "allowed" },
        ],
      },
      { provider: "codex", kind: "api-key", enabled: true, status: "ready", limitWindows: [] },
    ],
  };

  const health = assessCodexPoolHealth(primaryBlockedPool);
  assert.equal(health.healthy, false);
  assert.equal(health.readyOauthCount, 1);
  assert.equal(health.freshOauthCount, 0);
  assert.equal(health.readyApiKeyCount, 1);
});

test("unsupported reasoningLevel falls back to a supported level for the model", () => {
  const res = buildModelChains({
    providers: [{ id: "codex", available: true, reasoningLevels: [{ id: "low" }, { id: "medium" }] }],
    modelsByProvider: {
      codex: [
        {
          id: "gpt-6.1-sol",
          defaultReasoningEffort: "medium",
          supportedReasoningEfforts: [{ reasoningEffort: "low" }, { reasoningEffort: "medium" }],
        },
      ],
    },
    roleChains: {
      worker: [{ provider: "codex", model: "gpt-6.1-sol", reasoningLevel: "xhigh" }],
    },
  });

  assert.deepEqual(res.modelChains.worker, [
    { provider: "codex", model: "gpt-6.1-sol", reasoningLevel: "medium", family: "codex" },
  ]);
});

test("emits warning when a role resolves to zero live models", () => {
  const res = buildModelChains({
    providers: [],
    modelsByProvider: {},
  });

  assert.equal(res.modelChains.worker.length, 0);
  assert.ok(res.warnings.some((w) => w.includes('Role "worker" has 0 available models')));
});

test("missing Hydrogen preserves the available light fallbacks", () => {
  const res = buildModelChains({
    providers: SAMPLE_PROVIDERS,
    modelsByProvider: {
      ...SAMPLE_MODELS,
      "acp-antigravity": SAMPLE_MODELS["acp-antigravity"].filter(m => m.id !== "gemini-4-hydrogen"),
    },
  });
  assert.deepEqual(res.modelChains.light, [
    { provider: "codex", model: "gpt-6-luna", reasoningLevel: "medium", family: "codex" },
    { provider: "acp-opencode", model: "opencode/deepseek-v4.1-flash-free", reasoningLevel: "default", family: "deepseek" },
    { provider: "acp-opencode", model: "opencode/big-pickle", reasoningLevel: "medium", family: "acp-opencode" },
  ]);
});

test("every DEFAULT_ROLE_CHAINS tuple matches an executable literal case in both directions", async () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const wfSource = fs.readFileSync(path.join(repoRoot, ".bb/workflows/daily-episode.js"), "utf8");

  const dispatchSource = wfSource.slice(
    wfSource.indexOf("async function invokeLiteralAgent("),
    wfSource.indexOf("\n/**", wfSource.indexOf("async function invokeLiteralAgent(")),
  );
  const tuples = new Map(Object.values(DEFAULT_ROLE_CHAINS).flat().map(spec => [
    `${spec.provider}/${spec.model}${spec.reasoningLevel ? `/${spec.reasoningLevel}` : ""}`, spec,
  ]));
  const cases = [...dispatchSource.matchAll(/case "([^"]+)":/g)].map(match => match[1]);
  assert.deepEqual(new Set(cases), new Set(tuples.keys()));
  assert.equal(cases.length, tuples.size, "literal cases must be unique");

  const calls = [];
  const sentinel = { ok: true };
  const invoke = new Function("agent", `${dispatchSource}\nreturn invokeLiteralAgent;`)(async (prompt, options) => {
    calls.push({ prompt, options });
    return sentinel;
  });
  const schema = { type: "object" };
  for (const [key, spec] of tuples) {
    assert.ok(typeof spec.reasoningLevel === "string" && spec.reasoningLevel.length > 0,
      `BB workflows require explicit reasoningLevel for ${key}`);
    assert.equal(await invoke(spec, "fixture prompt", "fixture label", "fixture phase", schema), sentinel, key);
    const expected = {
      label: "fixture label", phase: "fixture phase", schema,
      provider: spec.provider, model: spec.model,
    };
    if (spec.reasoningLevel) expected.reasoningLevel = spec.reasoningLevel;
    assert.deepEqual(calls.at(-1), { prompt: "fixture prompt", options: expected }, key);
    assert.equal(Object.hasOwn(calls.at(-1).options, "reasoningLevel"), Boolean(spec.reasoningLevel), key);
  }
  const callCount = calls.length;
  await assert.rejects(invoke({ provider: "unknown", model: "unknown" }), /Unsupported literal model spec/);
  assert.equal(calls.length, callCount, "unknown tuples must fail before invoking agent");
});
