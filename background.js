// Draws still, wandering threads across the whole page. A new pattern on every load.
(function () {
  const svg = document.getElementById('threads');
  const width = Math.max(window.innerWidth, 600);
  const height = Math.max(window.innerHeight, 900);
  const between = (a, b) => a + Math.random() * (b - a);

  // The same hues as the number buttons in style.css, shuffled on each load.
  const colours = [340, 20, 45, 80, 140, 175, 205, 260, 300]
    .map(hue => `hsl(${hue}, 100%, 72%)`)
    .sort(() => Math.random() - 0.5);

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  const threads = Math.max(6, Math.min(12, Math.round(width * height / 140000)));

  // The page is split into small squares that remember how crowded they are.
  const SIZE = 100;
  const across = Math.ceil(width / SIZE);
  const down = Math.ceil(height / SIZE);
  const crowding = Array(across * down).fill(0);
  const onScreen = ([x, y]) => x >= 0 && x < width && y >= 0 && y < height;
  const squareOf = ([x, y]) => Math.floor(y / SIZE) * across + Math.floor(x / SIZE);

  // Walks from a point, changing direction gradually so the curve stays smooth.
  function walk(x, y, heading) {
    const points = [];
    let turn = 0;
    // Keep going until the thread has left the screen, so no loose ends show.
    for (let i = 0; i < 400 && x > -60 && x < width + 60 && y > -60 && y < height + 60; i++) {
      turn = turn * 0.94 + between(-0.035, 0.035);
      heading += turn;
      x += Math.cos(heading) * 16;
      y += Math.sin(heading) * 16;
      points.push([x, y]);
    }
    return points;
  }

  // A random thread, grown in both directions from its starting point.
  function randomThread() {
    const x = between(0, width);
    const y = between(0, height);
    const heading = between(0, Math.PI * 2);
    return [...walk(x, y, heading + Math.PI).reverse(), [x, y], ...walk(x, y, heading)];
  }

  // Lower is better: the thread runs through emptier parts of the page.
  function cost(points) {
    const visible = points.filter(onScreen);
    if (visible.length * 16 < Math.min(width, height) * 0.8) return Infinity; // too short
    const own = new Map();
    let total = 0;
    for (const point of visible) {
      const square = squareOf(point);
      const visits = own.get(square) || 0;
      total += crowding[square] + visits * 0.1; // also discourages tight curls
      own.set(square, visits + 1);
    }
    return total / visible.length;
  }

  // Marks the squares a thread uses, and their neighbours a little less.
  function claim(points) {
    for (const square of new Set(points.filter(onScreen).map(squareOf))) {
      const column = square % across;
      const row = Math.floor(square / across);
      for (let r = Math.max(0, row - 1); r <= Math.min(down - 1, row + 1); r++) {
        for (let c = Math.max(0, column - 1); c <= Math.min(across - 1, column + 1); c++) {
          crowding[r * across + c] += r === row && c === column ? 1 : 0.35;
        }
      }
    }
  }

  for (let n = 0; n < threads; n++) {
    // Try many random threads and keep the one that fills the emptiest space.
    let points, lowest = Infinity;
    for (let attempt = 0; attempt < 80; attempt++) {
      const candidate = randomThread();
      const score = cost(candidate);
      if (score < lowest) { lowest = score; points = candidate; }
    }
    if (!points) continue;
    claim(points);

    let d = `M${points[0]}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[i + 1];
      d += ` Q${ax},${ay} ${(ax + bx) / 2},${(ay + by) / 2}`;
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('stroke', colours[n % colours.length]);
    path.setAttribute('stroke-width', n % 2 ? 1.5 : 3);
    svg.append(path);
  }
})();
