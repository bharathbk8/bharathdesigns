import test from "node:test";
import assert from "node:assert/strict";
import { OpenRouterFallback } from "../js/openrouter-fallback.js";

const URL_ = "https://openrouter.ai/api/v1/chat/completions";
function fakeFetch(statuses) {
  const seen = [];
  const fn = async (_url, init) => {
    seen.push(JSON.parse(init.body).model);
    return { status: statuses[seen.length - 1] ?? 200 };
  };
  return { fn, seen };
}

test("default busy model is swapped and 429s fall through the list", async () => {
  const { fn, seen } = fakeFetch([429, 200]);
  const r = await OpenRouterFallback.send(fn, URL_, { method: "POST", body: JSON.stringify({ model: OpenRouterFallback.BUSY_MODEL, tools: [] }) });
  assert.equal(r.status, 200);
  assert.deepEqual(seen, OpenRouterFallback.MODELS.slice(0, 2));
});

test("paid models and other hosts pass through unchanged", async () => {
  const { fn, seen } = fakeFetch([429]);
  const r = await OpenRouterFallback.send(fn, URL_, { body: JSON.stringify({ model: "openai/gpt-5" }) });
  assert.equal(r.status, 429);
  assert.deepEqual(seen, ["openai/gpt-5"]);
  const other = fakeFetch([200]);
  await OpenRouterFallback.send(other.fn, "https://example.com/v1/chat/completions", { body: JSON.stringify({ model: OpenRouterFallback.BUSY_MODEL }) });
  assert.deepEqual(other.seen, [OpenRouterFallback.BUSY_MODEL]);
});

test("a free model the visitor chose stays first", () => {
  assert.equal(OpenRouterFallback.chainFor("z-ai/glm-5.3:free")[0], "z-ai/glm-5.3:free");
  assert.equal(OpenRouterFallback.chainFor("z-ai/glm-5.3:free").length, 4);
});

test("last answer is returned when every model is busy", async () => {
  const { fn, seen } = fakeFetch([429, 429, 429]);
  const r = await OpenRouterFallback.send(fn, URL_, { body: JSON.stringify({ model: OpenRouterFallback.BUSY_MODEL }) });
  assert.equal(r.status, 429);
  assert.equal(seen.length, 3);
});
