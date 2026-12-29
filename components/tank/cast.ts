// One betta per project. Shared by the page (coloured dots) and the scene, so it must not import three.js.

export type Betta = { body: string; belly: string; fin: string; tip: string; /** 0 = smooth half-moon fins, higher = crowntail */ spike: number; icon: string[] };

export const CAST: Record<string, Betta> = {
  "check-before-sign": {
    body: "#b3122f", belly: "#ff6a70", fin: "#ee2246", tip: "#ffb3b8", spike: 0,
    icon: ["########...", "#.....###..", "#.###...#..", "#.......#..", "#.####..#..", "#.........#", "#.###....##", "#....#..##.", "#....####..", "#.....##...", "#####......"],
  },
  totan: {
    body: "#8fd8e8", belly: "#f4ffff", fin: "#c9f3f8", tip: "#58c4e6", spike: 0.1,
    icon: ["...#.#.....", ".#.#.#.#...", ".#.#.#.#...", ".#.#.#.#...", ".#.#.#.#.#.", ".#######.#.", ".########..", ".########..", "..######...", "...####....", "...#..#...."],
  },
  "road-deaths": {
    body: "#d97208", belly: "#ffd766", fin: "#ff9c1f", tip: "#fff0a0", spike: 0.42,
    icon: ["...#####...", "..#######..", ".###...###.", ".##.....##.", ".###...###.", "..#######..", "...#####...", "....###....", ".....#.....", "..#.....#..", "...#####..."],
  },
  nexttraffic: {
    body: "#7a2bd0", belly: "#e58cff", fin: "#a94cf5", tip: "#ffa8e6", spike: 0.16,
    icon: ["...........", "...#####...", "..#..#..#..", ".#...#...#.", "###########", "###########", "##...#...##", "..##...##..", "..##...##..", "...........", "..........."],
  },
};
