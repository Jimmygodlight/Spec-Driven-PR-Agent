import {
  createSourceFile,
  isBindingElement,
  isElementAccessExpression,
  isIdentifier,
  isMetaProperty,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isStringLiteralLike,
  type Node,
  preProcessFile,
  ScriptTarget,
  SyntaxKind,
} from "typescript";
import { expect, it } from "vitest";

const sources = import.meta.glob<string>("../src/**/*.{ts,tsx,js,jsx,mjs}", {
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

// Guard against accidental capability changes in application source. Browser
// request interception, the build's CSP and feed tests check runtime behaviour.
const restricted = new Set([
  "process",
  "dangerouslySetInnerHTML",
  "innerHTML",
  "outerHTML",
  "insertAdjacentHTML",
  "srcDoc",
  "setHTMLUnsafe",
  "createContextualFragment",
  "eval",
  "Function",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "sendBeacon",
  "postMessage",
  "WebTransport",
  "RTCPeerConnection",
  "Worker",
  "SharedWorker",
]);

function capabilityName(node: Node) {
  if (isIdentifier(node)) return node.text;
  if (!isStringLiteralLike(node)) return;
  const parent = node.parent;
  if (
    (isElementAccessExpression(parent) && parent.argumentExpression === node) ||
    (isPropertyAssignment(parent) && parent.name === node) ||
    (isBindingElement(parent) && parent.propertyName === node)
  )
    return node.text;
}

function violations(file: string, source: string) {
  const problems: string[] = [];
  let fetchAllowed = file === "../src/offlineFeed.ts";
  function inspect(node: Node) {
    const parent = node.parent;
    if (isMetaProperty(node) && node.keywordToken === SyntaxKind.ImportKeyword) {
      // Never expose an environment object or a client variable to a component.
      if (
        !isPropertyAccessExpression(parent) ||
        parent.name.text !== "env" ||
        !isPropertyAccessExpression(parent.parent) ||
        parent.parent.name.text !== "PROD"
      )
        problems.push("import.meta");
    }
    const name = capabilityName(node);
    if (name && restricted.has(name)) problems.push(name);
    if (name === "localStorage" && file !== "../src/storage.ts") problems.push(name);
    if (name === "fetch") {
      if (!fetchAllowed) problems.push(name);
      fetchAllowed = false;
    }
    if (
      (name === "write" || name === "writeln") &&
      (isPropertyAccessExpression(parent) || isElementAccessExpression(parent)) &&
      isIdentifier(parent.expression) &&
      parent.expression.text === "document"
    )
      problems.push("document.write");
    node.forEachChild(inspect);
  }
  inspect(createSourceFile(file, source, ScriptTarget.Latest, true));
  return problems;
}

it("isolates localStorage and the public feed request and rejects unsafe client APIs", () => {
  for (const [file, source] of Object.entries(sources)) {
    expect(violations(file, source), file).toEqual([]);
  }
});

it("checks browser code and JSX without flagging display text or comments", () => {
  const file = "component.tsx";
  const display = `
    // fetch from a public list
    const production = import.meta.env.PROD;
    const label = <span>fetch and eval</span>;
    const text = "innerHTML";
  `;
  expect(violations(file, display)).toEqual([]);
  for (const [snippet, blocked] of [
    ["const value = import.meta.env.VITE_PRIVATE", "import.meta"],
    ["const { env } = import.meta", "import.meta"],
    ["const other = process.env.EXAMPLE", "process"],
    ["<span dangerouslySetInnerHTML={{ __html: text }} />", "dangerouslySetInnerHTML"],
    ['element["innerHTML"] = text', "innerHTML"],
    ["document.write(text)", "document.write"],
    ["eval(text)", "eval"],
    ["navigator.sendBeacon(url)", "sendBeacon"],
    ['window["fetch"](url)', "fetch"],
    ["new WebSocket(url)", "WebSocket"],
    ["const { localStorage } = window", "localStorage"],
  ]) {
    expect(violations(file, snippet), snippet).toEqual([blocked]);
  }
  expect(violations("../src/offlineFeed.ts", "fetch(a); fetch(b)")).toEqual(["fetch"]);
});
