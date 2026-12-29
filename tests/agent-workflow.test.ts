import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (file: string) => readFileSync(file, "utf8");

test("both agents share UI guidance and reproducible skill sources", () => {
  const installer = read("scripts/agents.mjs");
  const guide = read("AGENTS.md");
  const { skills } = JSON.parse(read("skills-lock.json"));
  assert.ok(read("CLAUDE.md").includes("UI work"));
  assert.ok(guide.includes("DESIGN.md"));
  assert.ok(read("DESIGN.md").includes("docs/product.md"));
  for (const [source, names] of Object.entries({
    "obra/superpowers": ["using-superpowers", "brainstorming"],
    "pbakaus/impeccable": ["impeccable"],
    "emilkowalski/skills": ["emil-design-eng", "review-animations"],
    "nextlevelbuilder/ui-ux-pro-max-skill": ["ui-ux-pro-max"],
    "anthropics/skills": ["frontend-design"],
    "superdesigndev/superdesign-skill": ["superdesign"],
  })) {
    assert.ok(installer.includes(source), source);
    for (const name of names) {
      assert.equal(skills[name].source, source);
      assert.equal(skills[name].installMode, "copy");
      assert.ok(guide.includes(name), name);
      if (source !== "obra/superpowers") assert.ok(installer.includes(name), name);
    }
  }
  assert.equal(skills["review-animations"].commit, skills["emil-design-eng"].commit);
});

test("Claude and Codex share the project guide and evidence checklist", () => {
  assert.match(read("CLAUDE.md"), /^@AGENTS\.md\s*$/m);
  const checklist = ".agents/skills/check-evidence/SKILL.md";
  assert.match(read(checklist), /^name: check-evidence\s*$/m);
  assert.ok(read(".claude/skills/check-evidence/SKILL.md").includes(checklist));
  assert.ok(read("AGENTS.md").includes(checklist));
});

test("the agent guide points to existing test files and npm scripts", () => {
  const guide = read("docs/agent-workflow.md");
  const { scripts } = JSON.parse(read("package.json"));
  for (const [, name] of guide.matchAll(/npm(?:\.cmd)? run ([\w:-]+)/g)) {
    assert.ok(Object.hasOwn(scripts, name), name);
  }
  for (const [file] of guide.matchAll(/tests\/[\w-]+\.(?:test|spec)\.ts/g)) {
    assert.ok(read(file).length, file);
  }
});

test("Claude Graphify hooks use the quoted project wrapper", () => {
  const { hooks } = JSON.parse(read(".claude/settings.json"));
  for (const [event, matcher, action] of [
    ["PreToolUse", "Bash|Grep", "search"],
    ["PreToolUse", "Read|Glob", "read"],
    ["SessionStart", "compact", "compact"],
  ]) {
    const group = hooks[event].find((item: { matcher: string }) => item.matcher === matcher);
    assert.ok(group?.hooks.some((hook: { command: string }) =>
      hook.command === 'node "$CLAUDE_PROJECT_DIR/scripts/graph.mjs" hook-guard ' + action
    ), matcher);
  }
});
