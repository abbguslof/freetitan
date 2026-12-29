// D-pad focus grid. It has no DOM dependency, so node can test it.

export type Box = { left: number; top: number; width: number; height: number };

// column 0 spans the whole sheet (for example the header). Columns 1..n sit
// side by side, and Up and Down stay inside them.
export type GridItem<T> = { node: T; box: Box; column: number };

export type GridRow<T> = { nodes: T[]; column: number; centre: number };

export type Grid<T> = { rows: GridRow<T>[]; row: number; col: number };

// fixedGrid builds a grid from rows that the caller already knows.
export function fixedGrid<T>(rows: T[][]): Grid<T> {
  return { rows: rows.map((nodes, i) => ({ nodes, column: 0, centre: i })), row: 0, col: 0 };
}

// layoutGrid groups items into rows by their rendered position, one column at
// a time. Items without a size are hidden and stay out of the grid.
export function layoutGrid<T>(items: GridItem<T>[]): Grid<T> {
  const middle = (item: GridItem<T>) => item.box.top + item.box.height / 2;
  const visible = items
    .filter((item) => item.box.width > 0 && item.box.height > 0)
    .sort((a, b) => a.column - b.column || middle(a) - middle(b));
  const lines: GridItem<T>[][] = [];
  for (const item of visible) {
    const line = lines[lines.length - 1];
    const first = line?.[0];
    const sameLine =
      first !== undefined &&
      first.column === item.column &&
      middle(item) - middle(first) <= Math.min(first.box.height, item.box.height) / 2;
    if (sameLine) line.push(item);
    else lines.push([item]);
  }
  const rows = lines.map((line) => ({
    nodes: line.sort((a, b) => a.box.left - b.box.left).map((item) => item.node),
    column: line[0].column,
    centre: middle(line[0]),
  }));
  return { rows, row: 0, col: 0 };
}

export function focusedNode<T>(grid: Grid<T>): T | undefined {
  return grid.rows[grid.row]?.nodes[grid.col];
}

// moveVertical steps to the next row in the same column. It wraps at the ends.
export function moveVertical<T>(grid: Grid<T>, step: 1 | -1): void {
  const count = grid.rows.length;
  const column = grid.rows[grid.row]?.column ?? 0;
  for (let i = 1; i <= count; i++) {
    const index = (grid.row + step * i + count * i) % count;
    const next = grid.rows[index];
    const reachable = column === 0 || next.column === 0 || next.column === column;
    if (!next.nodes.length || !reachable) continue;
    grid.row = index;
    grid.col = Math.min(grid.col, next.nodes.length - 1);
    return;
  }
}

// moveHorizontal steps inside the row. At the edge of a side-by-side column it
// enters the neighbour at the closest height; otherwise it wraps in the row.
export function moveHorizontal<T>(grid: Grid<T>, step: 1 | -1): void {
  const current = grid.rows[grid.row];
  if (!current?.nodes.length) return;
  const next = grid.col + step;
  if (next >= 0 && next < current.nodes.length) {
    grid.col = next;
    return;
  }
  const columns = [...new Set(grid.rows.map((row) => row.column))].filter((column) => column > 0);
  if (current.column > 0 && columns.length > 1) {
    const at = columns.indexOf(current.column);
    const target = columns[(at + step + columns.length) % columns.length];
    let best = -1;
    grid.rows.forEach((row, i) => {
      if (row.column !== target) return;
      if (best < 0 || Math.abs(row.centre - current.centre) < Math.abs(grid.rows[best].centre - current.centre)) best = i;
    });
    grid.row = best;
  }
  grid.col = step > 0 ? 0 : grid.rows[grid.row].nodes.length - 1;
}
