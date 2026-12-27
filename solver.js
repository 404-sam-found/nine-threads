// Sudoku logic engine. A grid is an array of 81 numbers, 0 = empty.
(function (root) {
  const range = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const rowOf = i => Math.floor(i / 9);
  const colOf = i => i % 9;
  const boxOf = i => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);
  const cells = [...Array(81).keys()];

  // The 27 units: every row, column and box must hold 1-9 exactly once.
  const units = [];
  for (const [kind, of] of [['box', boxOf], ['row', rowOf], ['column', colOf]]) {
    for (const n of range) {
      units.push({ kind, name: `${kind} ${n + 1}`, cells: cells.filter(i => of(i) === n) });
    }
  }
  const peers = cells.map(i => cells.filter(j => j !== i &&
    (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))));

  const cellName = i => `row ${rowOf(i) + 1}, column ${colOf(i) + 1}`;

  const TECHNIQUES = {
    hiddenSingle: { label: 'Hidden single', level: 1 },
    nakedSingle: { label: 'Naked single', level: 2 },
    lockedCandidate: { label: 'Locked candidate', level: 3 },
    nakedPair: { label: 'Naked pair', level: 4 },
  };

  function candidates(grid) {
    return grid.map((value, i) => {
      if (value) return new Set();
      const used = new Set(peers[i].map(j => grid[j]));
      return new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !used.has(d)));
    });
  }

  // Finders that place a digit.
  const placers = {
    hiddenSingle(grid, cand) {
      for (const unit of units) {
        for (let d = 1; d <= 9; d++) {
          const spots = unit.cells.filter(i => cand[i].has(d));
          if (spots.length === 1) {
            return {
              technique: 'hiddenSingle', cell: spots[0], digit: d, focus: unit.cells,
              reason: `In ${unit.name}, ${cellName(spots[0])} is the only cell that can still take ${d}.`,
            };
          }
        }
      }
      return null;
    },
    nakedSingle(grid, cand) {
      const i = cells.find(c => !grid[c] && cand[c].size === 1);
      if (i === undefined) return null;
      const d = [...cand[i]][0];
      return {
        technique: 'nakedSingle', cell: i, digit: d, focus: peers[i],
        reason: `At ${cellName(i)}, every other digit already appears in its row, column or box, so it must be ${d}.`,
      };
    },
  };

  // Finders that only remove candidates.
  const eliminators = {
    lockedCandidate(grid, cand) {
      for (const unit of units) {
        for (let d = 1; d <= 9; d++) {
          const spots = unit.cells.filter(i => cand[i].has(d));
          if (spots.length < 2) continue;
          for (const other of units) {
            if (other === unit || !spots.every(i => other.cells.includes(i))) continue;
            const remove = other.cells.filter(i => !unit.cells.includes(i) && cand[i].has(d));
            if (remove.length) {
              return {
                technique: 'lockedCandidate', remove: remove.map(i => [i, d]),
                reason: `In ${unit.name}, ${d} can only go where it overlaps ${other.name}. So ${d} is ruled out elsewhere in ${other.name}.`,
              };
            }
          }
        }
      }
      return null;
    },
    nakedPair(grid, cand) {
      for (const unit of units) {
        const twos = unit.cells.filter(i => cand[i].size === 2);
        for (const a of twos) {
          for (const b of twos) {
            if (b <= a || ![...cand[a]].every(d => cand[b].has(d))) continue;
            const remove = [];
            for (const i of unit.cells) {
              if (i === a || i === b) continue;
              for (const d of cand[a]) if (cand[i].has(d)) remove.push([i, d]);
            }
            if (remove.length) {
              const [x, y] = [...cand[a]];
              return {
                technique: 'nakedPair', remove,
                reason: `In ${unit.name}, ${cellName(a)} and ${cellName(b)} can only be ${x} or ${y}. Those two digits are taken, so no other cell in ${unit.name} can use them.`,
              };
            }
          }
        }
      }
      return null;
    },
  };

  // Returns the next digit that logic can place, with the eliminations needed first.
  // `prefer` is a technique to practise: it is used if it applies right now.
  function nextStep(grid, prefer) {
    const cand = candidates(grid);
    const before = [];
    if (prefer && placers[prefer]) {
      const move = placers[prefer](grid, cand);
      if (move) return { ...move, before };
    }
    for (;;) {
      for (const find of Object.values(placers)) {
        const move = find(grid, cand);
        if (move) return { ...move, before };
      }
      let step = null;
      for (const find of Object.values(eliminators)) {
        step = find(grid, cand);
        if (step) break;
      }
      if (!step) return null;
      for (const [i, d] of step.remove) cand[i].delete(d);
      before.push(step);
    }
  }

  // Solves by logic only. `level` is the hardest technique that was needed.
  function solve(puzzle) {
    const grid = puzzle.slice();
    const used = new Set();
    let level = 0;
    for (;;) {
      const move = nextStep(grid);
      if (!move) break;
      for (const step of [...move.before, move]) {
        used.add(step.technique);
        level = Math.max(level, TECHNIQUES[step.technique].level);
      }
      grid[move.cell] = move.digit;
    }
    return { solved: grid.every(Boolean), grid, level, used: [...used] };
  }

  function shuffle(list, random) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // A random completed grid, built by backtracking.
  function fullGrid(random) {
    const grid = Array(81).fill(0);
    (function fill(i) {
      if (i === 81) return true;
      for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) {
        if (peers[i].some(j => grid[j] === d)) continue;
        grid[i] = d;
        if (fill(i + 1)) return true;
      }
      grid[i] = 0;
      return false;
    })(0);
    return grid;
  }

  const LEVELS = {
    easy: { maxLevel: 2, minLevel: 1, minClues: 40 },
    medium: { maxLevel: 2, minLevel: 1, minClues: 17 },
    hard: { maxLevel: 4, minLevel: 3, minClues: 17 },
  };

  // Removes clues only while logic can still finish the puzzle.
  // Because every step is forced, such a puzzle has exactly one solution.
  function generate(difficulty, random = Math.random) {
    const rules = LEVELS[difficulty];
    let result;
    for (let attempt = 0; attempt < 60; attempt++) {
      const solution = fullGrid(random);
      const puzzle = solution.slice();
      let clues = 81;
      for (const i of shuffle(cells.slice(), random)) {
        if (clues <= rules.minClues) break;
        puzzle[i] = 0;
        const check = solve(puzzle);
        if (check.solved && check.level <= rules.maxLevel) clues--;
        else puzzle[i] = solution[i];
      }
      result = { puzzle, solution, level: solve(puzzle).level };
      if (result.level >= rules.minLevel) break;
    }
    return result;
  }

  const api = { TECHNIQUES, nextStep, solve, generate, peers, cellName };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sudoku = api;
})(this);
