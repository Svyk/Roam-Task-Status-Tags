import assert from "node:assert/strict";
import test from "node:test";

import { AI_META, AI_META_KEY, AI_TOOL_NAMES, createAiToolsManager } from "../src/ai-tools.js";

function makeManager(windowLike, extensionAPI) {
  const api = { statuses: () => [], addEventListener() {}, removeEventListener() {} };
  return createAiToolsManager({
    extensionAPI: extensionAPI ?? { ai: { addTool() {}, removeTool() {} } },
    api,
    setStatusForAgent: async () => ({ status: "updated", didWrite: true }),
    windowLike,
  });
}

test("Tool Hub meta entry registers with the AI tools and is bounded", () => {
  const win = {};
  const manager = makeManager(win);
  manager.sync(true);
  const entry = win.RoamExtensionTools[AI_META_KEY];
  assert.equal(AI_META_KEY, "task-status-tags-meta");
  assert.equal(entry.nativeExtension, "https://svyk.github.io/Roam-Task-Status-Tags/");
  assert.equal(entry.name, "Task Status Tags");
  assert.deepEqual(entry.tools, []);
  assert.ok(entry.description.length > 0 && entry.description.length <= 220);
  assert.ok(entry.guide.length > 0 && entry.guide.length <= 900);
  assert.ok(entry.keywords.length > 0 && entry.keywords.length <= 24);
  assert.ok(entry.examples.length > 0 && entry.examples.length <= 12);
  for (const keyword of entry.keywords) assert.equal(keyword, keyword.toLowerCase());
  for (const name of AI_TOOL_NAMES) assert.ok(entry.guide.includes(name), name);
  assert.deepEqual(entry.keywords, [...AI_META.keywords]);

  manager.sync(false);
  assert.equal(AI_META_KEY in win.RoamExtensionTools, false);
  manager.sync(true);
  assert.ok(win.RoamExtensionTools[AI_META_KEY]);
  manager.dispose();
  assert.equal(AI_META_KEY in win.RoamExtensionTools, false);
});

test("Tool Hub meta unload leaves other and replaced entries alone", () => {
  const other = { tools: [] };
  const win = { RoamExtensionTools: { "better-tasks": other } };
  const manager = makeManager(win);
  manager.sync(true);
  const replacement = { tools: [] };
  win.RoamExtensionTools[AI_META_KEY] = replacement;
  manager.dispose();
  assert.equal(win.RoamExtensionTools[AI_META_KEY], replacement);
  assert.equal(win.RoamExtensionTools["better-tasks"], other);
});

test("Tool Hub meta is skipped without Roam's AI tool API", () => {
  const win = {};
  const manager = makeManager(win, {});
  manager.sync(true);
  assert.equal(win.RoamExtensionTools, undefined);
  manager.dispose();
});
