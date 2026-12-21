/**
 * The Claude plugin (plugin/, .claude-plugin/marketplace.json) and the MCP
 * Registry entry (server.json) are static files; keep them in step with the
 * server and the site constants.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ATTRIBUTION, LICENSE_URL, SITE_URL } from "../site";
import { SERVER_VERSION } from "./server";

const root = join(import.meta.dir, "..", "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const json = (path: string) => JSON.parse(read(path));

const MCP_URL = `${SITE_URL}/api/mcp`;
const toolNames = [...read("src/lib/mcp/server.ts").matchAll(/registerTool\(\s*"(hng_\w+)"/g)].map((m) => m[1]!);

describe("plugin and registry files", () => {
  test("the server registers the six tools", () => {
    expect(toolNames.length).toBe(6);
  });

  test("server.json (MCP Registry)", () => {
    const s = json("server.json");
    expect(s.name).toMatch(/^io\.github\.toyjack\//);
    expect(s.description.length).toBeLessThanOrEqual(100);
    expect(s.version).toBe(SERVER_VERSION);
    expect(s.remotes).toEqual([{ type: "streamable-http", url: MCP_URL }]);
  });

  test("marketplace points at the plugin, whose MCP config is the live server", () => {
    const m = json(".claude-plugin/marketplace.json");
    const entry = m.plugins[0];
    expect(entry.source).toBe("./plugin");
    const plugin = json("plugin/.claude-plugin/plugin.json");
    expect(plugin.name).toBe(entry.name);
    expect(plugin.version).toBe(SERVER_VERSION);
    expect(json("plugin/.mcp.json").mcpServers.hng).toEqual({ type: "http", url: MCP_URL });
    expect(existsSync(join(root, "plugin", "skills", "hng-glyph-research", "SKILL.md"))).toBe(true);
  });

  test("the skill names every tool, no others, and the current license", () => {
    const skill = read("plugin/skills/hng-glyph-research/SKILL.md");
    expect(skill.startsWith("---\nname: hng-glyph-research\ndescription: ")).toBe(true);
    const mentioned = new Set([...skill.matchAll(/`(hng_\w+)`/g)].map((m) => m[1]!));
    expect([...mentioned].sort()).toEqual([...toolNames].sort());
    expect(skill).toContain(LICENSE_URL);
    expect(skill).toContain(ATTRIBUTION);
    expect(skill).toContain(`${SITE_URL}/data`);
  });
});
