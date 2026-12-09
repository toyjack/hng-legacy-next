import { describe, expect, test } from "bun:test";
import ja from "./ja.json";
import zh from "./zh.json";
import en from "./en.json";

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [prefix + k] : keys(v, `${prefix}${k}.`)));
}

/** ICU arguments and rich-text tags used by a message, e.g. {count} or <link>. */
function placeholders(message: string): string[] {
  const args = [...message.matchAll(/\{(\w+)/g)].map((m) => `{${m[1]}}`);
  const tags = [...message.matchAll(/<(\w+)>/g)].map((m) => `<${m[1]}>`);
  return [...new Set([...args, ...tags])].sort();
}

function get(tree: Tree, path: string): string {
  return path.split(".").reduce<string | Tree>((node, k) => (node as Tree)[k]!, tree) as string;
}

describe("UI messages", () => {
  const base = keys(ja as Tree).sort();

  for (const [name, messages] of Object.entries({ zh, en })) {
    test(`${name} has exactly the keys of ja`, () => {
      expect(keys(messages as Tree).sort()).toEqual(base);
    });

    test(`${name} uses the same placeholders as ja`, () => {
      for (const key of base) {
        expect({ key, p: placeholders(get(messages as Tree, key)) }).toEqual({ key, p: placeholders(get(ja as Tree, key)) });
      }
    });
  }
});
