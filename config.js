// Plan de la maison : # mur, . sol, K clé, P départ, G Granny, E porte de sortie
const MAP = [
  "###############",
  "#P....#......K#",
  "#.....#.......#",
  "#.....#.......#",
  "###.#####.#####",
  "#.............#",
  "#..K.......G..#",
  "###.#####.#####",
  "#.....#.......#",
  "#K............#",
  "#######E#######"
];
const CELL = 4, WALL_H = 3.2;
const ROWS = MAP.length, COLS = MAP[0].length;

function cellAt(x, z) {
  const c = Math.floor(x / CELL), r = Math.floor(z / CELL);
  return (MAP[r] && MAP[r][c]) || '#';
}
function isSolid(x, z) { const ch = cellAt(x, z); return ch === '#' || ch === 'E'; }
function toWorld(c, r) { return { x: (c + .5) * CELL, z: (r + .5) * CELL }; }
