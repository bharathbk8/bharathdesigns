// openrouter-fallback.js - keeps the Studio Desk chat working on OpenRouter's free models.
//
// The runtime's "Connect OpenRouter" button picks one free model. Free models are shared,
// so that one often answers 429 (rate limited upstream). This file does not change the
// runtime. It only touches chat requests that this page sends to OpenRouter:
//   1. A request for the default free model asks for a model that handles tool calls well.
//   2. If OpenRouter answers 429 or 503, the same request is retried on the next free model.
// Keys are never read, logged or changed here.

export class OpenRouterFallback {
  /** The runtime's default free model, which is often rate limited. */
  static BUSY_MODEL = "google/gemma-4-31b-it:free";

  /** Free models that handle tool calls, tried in this order. The last one routes to any free model. */
  static MODELS = [
    "nvidia/nemotron-3.5-super-vl:free",
    "nvidia/nemotron-3.5-lightning:free",
    "openrouter/free",
  ];

  static ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

  /** Statuses that mean "this model is busy right now", so another model may answer. */
  static RETRY_STATUSES = new Set([429, 502, 503]);

  /**
   * Wrap window.fetch once. Other requests pass through untouched.
   *
   * :param win: The window to patch (a stub in tests).
   */
  static install(win = globalThis) {
    if (!win.fetch || win.fetch.__studioFallback) return;
    const original = win.fetch.bind(win);
    const wrapped = (input, init) => OpenRouterFallback.send(original, input, init);
    wrapped.__studioFallback = true;
    win.fetch = wrapped;
  }

  /**
   * Send one request, swapping the model and retrying only for OpenRouter chat calls.
   */
  static async send(fetchFn, input, init) {
    const url = typeof input === "string" ? input : input?.url || String(input);
    if (!url.startsWith(OpenRouterFallback.ENDPOINT) || !init || typeof init.body !== "string") {
      return fetchFn(input, init);
    }
    let body;
    try { body = JSON.parse(init.body); } catch { return fetchFn(input, init); }
    const chain = OpenRouterFallback.chainFor(body.model);
    if (!chain) return fetchFn(input, init);
    let response;
    for (let i = 0; i < chain.length; i++) {
      const next = { ...init, body: JSON.stringify({ ...body, model: chain[i] }) };
      response = await fetchFn(input, next);
      if (!OpenRouterFallback.RETRY_STATUSES.has(response.status) || i === chain.length - 1) break;
      console.info(`OpenRouter model ${chain[i]} is busy (${response.status}); trying ${chain[i + 1]}.`);
    }
    return response;
  }

  /**
   * The models to try for a requested model, or null to leave the request alone.
   * The default free model goes through the whole list. A free model the visitor chose
   * keeps its place first, with the list behind it. Paid models are never changed.
   */
  static chainFor(model) {
    if (typeof model !== "string") return null;
    if (model === OpenRouterFallback.BUSY_MODEL) return [...OpenRouterFallback.MODELS];
    if (model.endsWith(":free") || model === "openrouter/free") {
      return [model, ...OpenRouterFallback.MODELS.filter((m) => m !== model)];
    }
    return null;
  }
}

OpenRouterFallback.install();
