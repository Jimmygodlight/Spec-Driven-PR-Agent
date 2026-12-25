import { createSourceFile, isIdentifier, type Node, preProcessFile, ScriptTarget } from "typescript";
import { expect, it } from "vitest";

const sources = import.meta.glob<string>("../src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

const allowed: Record<string, string[]> = {
  model: [],
  workspace: ["./model"],
  ranking: ["./model", "./catalog"],
  catalog: ["./model"],
  sample: ["./model"],
  storage: ["./model"],
};

function imports(source: string) {
  return preProcessFile(source, true, true).importedFiles.map(({ fileName }) =>
    fileName.replace(/\.[jt]sx?$/, ""),
  );
}

it.each(Object.entries(allowed))("limits the dependencies of %s.ts", (name, permitted) => {
  const source = sources[`../src/${name}.ts`];
  expect(source).toBeDefined();
  for (const dependency of imports(source)) {
    expect(permitted, `${name}.ts imports ${dependency}`).toContain(dependency);
  }
});

it("keeps storage and sample imports in the workspace controller", () => {
  for (const [file, source] of Object.entries(sources)) {
    if (file === "../src/useWorkspace.ts") continue;
    for (const dependency of imports(source)) {
      expect(dependency, `Unexpected import in ${file}`).not.toMatch(/\/(storage|sample)$/);
    }
  }
});

function usesLocalStorage(node: Node): boolean {
  return (isIdentifier(node) && node.text === "localStorage") || !!node.forEachChild(usesLocalStorage);
}

it("isolates direct localStorage access in storage.ts", () => {
  for (const [file, source] of Object.entries(sources)) {
    if (file === "../src/storage.ts") continue;
    const tree = createSourceFile(file, source, ScriptTarget.Latest);
    expect(usesLocalStorage(tree), `${file} accesses localStorage`).toBe(false);
  }
});
