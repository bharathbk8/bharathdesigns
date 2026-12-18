// Checks that the Studio Desk's network, manifest, page actions and shared reads work
// together, with the real runtime, the real page code and a scripted model.
// Run from the site folder: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, dispatchToolCall, runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const NETWORK_NAME = "studio_desk";
const BASE = "http://localhost:8080";
const CALL_BUDGET = 16000;

globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
const { Brief, STUDIO } = await import("../js/studio-data.js");
// Pin today's date, so the timeline tests pass on any day.
Brief.clock = () => "2026-12-18";
const { App } = await import("../js/studio.js");
const { registerActions } = await import("../site-actions.js");
const bridge = await import("../bridge/bridge-actions.js");
const { AssistantMount } = await import("../site.js");

const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const network = new AgentNetwork(config, NETWORK_NAME);

/**
 * Register a module's actions in a fresh registry.
 *
 * :param register: The module's registerActions export.
 * :return: The registry.
 */
async function registryFor(register) {
  const registry = new ActionRegistry();
  await register({ register: registry.register.bind(registry, { base: BASE, network: NETWORK_NAME }) });
  return registry;
}

/**
 * Build the runner context the engine would pass to runAgent.
 *
 * :param registry: The action registry.
 * :param model: The scripted model.
 * :return: The context.
 */
function context(registry, model) {
  return {
    network: network,
    manifest: manifest,
    actions: registry,
    baseOrigin: BASE,
    displayOrigin: new URL(BASE).host,
    trace: new TraceBus(),
    isTop: true,
    frontMan: network.findFrontMan(),
    history: [],
    llm: model,
    confirmWebsiteActions: async () => true,
  };
}

/**
 * Find the front agent's tool for one website action.
 *
 * :param ctx: The runner context.
 * :param name: The action name without "website_".
 * :return: The tool entry.
 */
async function tool(ctx, name) {
  const table = await buildToolTable(ctx, network.getAgentSpec(network.findFrontMan()), [], null);
  return table.toolByName.get(`website_${name}`);
}

test("the network validates and the manifest lists it", () => {
  const problems = validateNetwork(network);
  assert.deepEqual(problems.errors, []);
  assert.equal(manifest.networks[0].name, NETWORK_NAME);
  assert.equal(manifest.networks[0].front_man, network.findFrontMan());
  assert.deepEqual(manifest.networks[0].sample_queries, config.metadata.sample_queries);
});

test("every manifest action is registered on the page, and only reads are shared", async () => {
  const page = await registryFor(registerActions);
  const pageNames = page.catalog({ base: BASE, network: NETWORK_NAME }).map((entry) => entry.name).sort();
  assert.deepEqual(pageNames, [...manifest.actions.agentTools].sort());
  const shared = [];
  await bridge.registerActions({ register: (definition) => shared.push(definition) });
  assert.deepEqual(shared.map((entry) => entry.name).sort(), ["check_timeline", "get_studio_info"]);
  for (const entry of shared) {
    assert.equal(entry.effect, "read");
    assert.equal(entry.availability, "bridge");
  }
});

test("a front agent call stays within the character budget", async () => {
  const registry = await registryFor(registerActions);
  const model = new ScriptedModel([{ text: "Hi." }]);
  await runAgent(context(registry, model), network.findFrontMan(), "Hello", null, []);
  const call = model.calls[0];
  const size = JSON.stringify(call.messages.filter((m) => m.role === "system")).length + JSON.stringify(call.tools).length;
  assert.ok(size < CALL_BUDGET, `One call sends ${size} characters.`);
});

test("the studio facts match the page", () => {
  for (const service of STUDIO.services) {
    assert.ok(html.includes(`<h3>${service.name.replace("+", "+")}</h3>`), `${service.name} is not on the page.`);
    assert.ok(html.includes(`value="${service.id}"`), `${service.id} is not in the brief's service list.`);
  }
  for (const item of STUDIO.work) {
    assert.ok(html.includes(item.title), `${item.title} is not on the page.`);
  }
  assert.ok(html.includes(STUDIO.availability));
});

test("update_brief fills the page's form and the brief becomes ready", async () => {
  App.page.clearBrief();
  const registry = await registryFor(registerActions);
  const ctx = context(registry, new ScriptedModel([]));
  const receipt = await dispatchToolCall(ctx, await tool(ctx, "update_brief"), {
    brand: "Kaapi Tales",
    product: "Single-origin coffee",
    service: "design_build",
    goal: "Launch cold brew",
    assets: ["product_photos", "logo"],
    deadline: "2027-01-08",
  }, null, []);
  assert.equal(receipt.status, "succeeded");
  assert.equal(receipt.result.ok, true);
  assert.equal(receipt.result.ready, true);
  assert.equal(receipt.result.timeline.fit, "comfortable");
  assert.equal(document.getElementById("brief-brand").value, "Kaapi Tales");
  assert.equal(document.getElementById("brief-service").value, "design_build");
  assert.equal(document.getElementById("brief-asset-logo").checked, true);
  assert.equal(document.getElementById("brief-asset-copy").checked, false);
  assert.ok(document.getElementById("brief-brand").getAttribute("data-agent-filled"));
  assert.equal(document.getElementById("brief-progress").textContent, "Ready to send");
  const href = document.getElementById("brief-send-whatsapp").getAttribute("href");
  assert.ok(href.startsWith("https://wa.me/917395988666?text="));
  assert.ok(decodeURIComponent(href).includes("Brand name: Kaapi Tales"));
  assert.ok(decodeURIComponent(href).includes("What you have ready: Logo, Product photos"));
});

test("update_brief refuses a bad field and changes nothing", async () => {
  const before = App.page.getBrief();
  const result = App.page.updateBrief({ brand: "Other", currentSite: "not a site" }, true);
  assert.equal(result.ok, false);
  assert.equal(result.field, "currentSite");
  assert.deepEqual(App.page.getBrief(), before);
  assert.equal(document.getElementById("brief-error").hidden, false);
});

test("the schema stops a service the studio does not offer", async () => {
  const registry = await registryFor(registerActions);
  const ctx = context(registry, new ScriptedModel([]));
  const before = App.page.getBrief();
  await assert.rejects(dispatchToolCall(ctx, await tool(ctx, "update_brief"), { service: "logo_design" }, null, []), /service/);
  assert.deepEqual(App.page.getBrief(), before);
});

test("a visitor's own edit goes through the same rules", () => {
  App.page.clearBrief();
  const input = document.getElementById("brief-brand");
  input.value = "Hand typed";
  input.dispatch("change");
  assert.equal(App.page.getBrief().brief.brand, "Hand typed");
  assert.ok(!input.getAttribute("data-agent-filled"));
  assert.equal(document.getElementById("brief-send-email").getAttribute("aria-disabled"), "true");
});

test("the timeline check counts working days and flags a launch that is too soon", () => {
  assert.equal(Brief.workingDaysBetween("2026-12-18", "2026-12-25"), 5);
  assert.equal(Brief.checkTimeline("ux_audit", "2026-12-24", "2026-12-18").fit, "tight");
  assert.equal(Brief.checkTimeline("design_build", "2026-12-24", "2026-12-18").fit, "too_soon");
  assert.equal(Brief.checkTimeline("landing_design", "2026-12-18", "2026-12-18").fit, "past");
  assert.equal(Brief.checkTimeline("landing_design", "", "2026-12-18").fit, "unknown");
  assert.equal(Brief.checkTimeline("landing_design", "2027-02-30", "2026-12-18").ok, false);
  assert.equal(Brief.checkTimeline("seo", "", "2026-12-18").ok, false);
});

test("the shared read gives absolute links for another site's visitor", async () => {
  const shared = [];
  await bridge.registerActions({ register: (definition) => shared.push(definition) });
  const info = shared.find((entry) => entry.name === "get_studio_info").execute({});
  assert.ok(info.work.every((item) => item.link.startsWith("https://bharathbk8.github.io/bharathdesigns/")));
  assert.equal(info.briefDesk, "https://bharathbk8.github.io/bharathdesigns/#desk");
});

test("a scripted turn reads the facts and fills the brief", async () => {
  App.page.clearBrief();
  const registry = await registryFor(registerActions);
  const model = new ScriptedModel([
    { tool: "website_get_studio_info", arguments: {} },
    { tool: "website_update_brief", arguments: { brand: "Mitti", product: "Clay cookware", service: "landing_design" } },
    { text: "I've added Mitti to your brief. What must the page do?" },
  ]);
  const result = await runAgent(context(registry, model), network.findFrontMan(), "I run Mitti, clay cookware, need a landing page design", null, []);
  assert.ok(String(result.text || result).length > 0);
  assert.deepEqual(App.page.getBrief().missing, ["What the page must do"]);
});

test("site.js has a greeting and no unfinished dialogs", () => {
  assert.ok(!AssistantMount.GREETING.includes("TODO"));
  assert.deepEqual(AssistantMount.DIALOGS, {});
});
