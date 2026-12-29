import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

let vite;
let grid;

before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL("..", import.meta.url)),
    configFile: false,
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, watch: null },
  });
  grid = await vite.ssrLoadModule("/src/grid.ts");
});

after(() => vite?.close());

const item = (node, column, left, top, width = 80, height = 40) => ({ node, column, box: { left, top, width, height } });

// A header, a left column with three rows, and a right column whose rows sit at
// other heights.
const settings = () =>
  grid.layoutGrid([
    item("close", 0, 900, 0),
    item("red", 1, 0, 100),
    item("blue", 1, 100, 100),
    item("24h", 1, 0, 200),
    item("12h", 1, 100, 200),
    item("reset", 1, 0, 300),
    item("hidden", 1, 0, 0, 0, 0),
    item("privacy", 2, 500, 150),
    item("restore", 2, 500, 290),
    item("restart", 2, 600, 290),
  ]);

const press = (g, move, step, times) => {
  const seen = [];
  for (let i = 0; i < times; i++) {
    move(g, step);
    seen.push(grid.focusedNode(g));
  }
  return seen;
};

test("rows follow the rendered position and leave out hidden items", () => {
  assert.deepEqual(
    settings().rows.map((row) => row.nodes),
    [["close"], ["red", "blue"], ["24h", "12h"], ["reset"], ["privacy"], ["restore", "restart"]],
  );
});

test("Down stays in the column and wraps to the header", () => {
  assert.deepEqual(press(settings(), grid.moveVertical, 1, 5), ["red", "24h", "reset", "close", "red"]);
});

test("Up and Down stay in the right column", () => {
  const g = settings();
  g.row = 4;
  assert.deepEqual(press(g, grid.moveVertical, 1, 2), ["restore", "close"]);
  g.row = 5;
  assert.deepEqual(press(g, grid.moveVertical, -1, 2), ["privacy", "close"]);
});

test("Left and Right cross columns at the closest height", () => {
  const g = settings();
  g.row = 3;
  assert.deepEqual(press(g, grid.moveHorizontal, 1, 3), ["restore", "restart", "reset"]);
  assert.deepEqual(press(g, grid.moveHorizontal, -1, 1), ["restart"]);
});

test("a row without side-by-side columns wraps", () => {
  const g = grid.fixedGrid([["a", "b"], [], ["c"]]);
  assert.deepEqual(press(g, grid.moveHorizontal, -1, 2), ["b", "a"]);
  assert.deepEqual(press(g, grid.moveVertical, 1, 2), ["c", "a"]);
});

test("an empty grid ignores input", () => {
  const g = grid.layoutGrid([]);
  grid.moveVertical(g, 1);
  grid.moveHorizontal(g, 1);
  assert.equal(grid.focusedNode(g), undefined);
});
