const $ = id => document.getElementById(id);
const STORE = 'nineThreadsSkills';
let game, grid, selected, hint, hintStage, mistakes;

// How many times the learner needed help with each technique (kept in this browser).
function loadSkills() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function recordHelp(technique) {
  const skills = loadSkills();
  skills[technique] = (skills[technique] || 0) + 1;
  try { localStorage.setItem(STORE, JSON.stringify(skills)); } catch { /* storage blocked */ }
  showSkills();
}
function weakest() {
  const entries = Object.entries(loadSkills()).sort((a, b) => b[1] - a[1]);
  return entries.length ? entries[0][0] : undefined;
}
function showSkills() {
  const skills = loadSkills();
  $('skills').replaceChildren(...Object.entries(Sudoku.TECHNIQUES).map(([key, t]) => {
    const li = document.createElement('li');
    li.textContent = `${t.label}: ${skills[key] || 0}`;
    return li;
  }));
}

function say(text) { $('message').textContent = text; }

function confetti() {
  const colours = ['#ff3ea5', '#ffe14d', '#2ee6d6', '#7b2ff7', '#ff9f1c'];
  for (let i = 0; i < 120; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colours[i % colours.length];
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;
    piece.style.animationDelay = `${Math.random()}s`;
    piece.addEventListener('animationend', () => piece.remove());
    document.body.append(piece);
  }
}

function newGame() {
  say('Creating a puzzle...');
  setTimeout(() => {
    game = Sudoku.generate($('difficulty').value);
    grid = game.puzzle.slice();
    selected = null;
    mistakes = 0;
    clearHint();
    const hardest = Object.values(Sudoku.TECHNIQUES).find(t => t.level === game.level);
    say(`Pick an empty cell. Hardest technique needed: ${hardest.label.toLowerCase()}.`);
    render();
  }, 20);
}

function clearHint() { hint = null; hintStage = 0; }

function render() {
  const wrong = i => grid[i] && grid[i] !== game.solution[i];
  const buttons = $('board').children;
  for (let i = 0; i < 81; i++) {
    const b = buttons[i];
    b.textContent = grid[i] || '';
    const classes = [];
    if (game.puzzle[i]) classes.push('given');
    if (hint && hintStage >= 2 && (hint.focus || []).includes(i)) classes.push('focus');
    if (hint && hintStage >= 2 && hint.cell === i) classes.push('target');
    if (selected === i) classes.push('selected');
    else if (selected !== null && Sudoku.peers[selected].includes(i)) classes.push('peer');
    if (wrong(i)) classes.push('wrong');
    b.className = classes.join(' ');
    b.setAttribute('aria-label', `${Sudoku.cellName(i)}: ${grid[i] || 'empty'}`);
  }
}

function enter(digit) {
  if (!game || selected === null || game.puzzle[selected]) return;
  grid[selected] = digit;
  clearHint();
  if (digit && digit !== game.solution[selected]) {
    mistakes++;
    say(`${digit} does not belong there. Press Hint if you are stuck.`);
  } else if (grid.every((v, i) => v === game.solution[i])) {
    say(`Solved! Mistakes: ${mistakes}.`);
    confetti();
  } else {
    say('Keep going.');
  }
  render();
}

// Each press reveals a little more: technique, then place, then answer.
function giveHint() {
  if (!game) return;
  const bad = grid.findIndex((v, i) => v && v !== game.solution[i]);
  if (bad !== -1) {
    selected = bad;
    say(`Fix this first: the ${grid[bad]} at ${Sudoku.cellName(bad)} is wrong.`);
    render();
    return;
  }
  if (!hint) {
    hint = Sudoku.nextStep(grid, weakest());
    if (!hint) { say('Nothing left to solve.'); return; }
    hintStage = 0;
  }
  hintStage = Math.min(hintStage + 1, 3);
  const steps = [...hint.before, hint];
  const hardest = steps.reduce((a, b) =>
    Sudoku.TECHNIQUES[b.technique].level > Sudoku.TECHNIQUES[a.technique].level ? b : a);
  const label = Sudoku.TECHNIQUES[hardest.technique].label;
  if (hintStage === 1) {
    recordHelp(hardest.technique);
    say(`Hint 1 of 3: look for a ${label.toLowerCase()}.`);
  } else if (hintStage === 2) {
    say(`Hint 2 of 3: look at the highlighted area and the cell at ${Sudoku.cellName(hint.cell)}.`);
  } else {
    say(`Hint 3 of 3: ${steps.map(s => s.reason).join(' Then: ')}`);
  }
  render();
}

for (let i = 0; i < 81; i++) {
  const b = document.createElement('button');
  b.addEventListener('click', () => { selected = i; if (game) render(); });
  $('board').append(b);
}
for (let d = 1; d <= 9; d++) {
  const b = document.createElement('button');
  b.textContent = d;
  b.addEventListener('click', () => enter(d));
  $('pad').append(b);
}
$('erase').addEventListener('click', () => enter(0));
$('hint').addEventListener('click', giveHint);
$('new').addEventListener('click', newGame);
$('reset').addEventListener('click', () => {
  try { localStorage.removeItem(STORE); } catch { /* storage blocked */ }
  showSkills();
});
document.addEventListener('keydown', e => {
  if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
  else if (e.key === 'Backspace' || e.key === 'Delete') enter(0);
  else if (selected !== null && e.key.startsWith('Arrow')) {
    const move = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    selected = (selected + move + 81) % 81;
    e.preventDefault();
    render();
  }
});

showSkills();
newGame();
