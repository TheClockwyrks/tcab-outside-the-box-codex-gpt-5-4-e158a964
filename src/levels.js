const N = 1;
const E = 2;
const S = 4;
const W = 8;

function parseRows(rows) {
  return rows.map((row) => row.split("").map((cell) => parseInt(cell, 16)));
}

function makePattern(size, solved, visibleRows) {
  const visible = parseRows(visibleRows);
  const pattern = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const localX = x - solved.x;
      const localY = y - solved.y;
      if (localX < 0 || localY < 0 || localX >= size || localY >= size) continue;
      pattern[localY][localX] = visible[y][x];
    }
  }
  return pattern;
}

function sheet(id, label, color, ink, start, solved, visibleRows) {
  return {
    id,
    label,
    color,
    ink,
    start,
    solved,
    pattern: makePattern(visibleRows.length, solved, visibleRows),
  };
}

export const levels = [
  {
    id: 1,
    title: "First Glance",
    size: 5,
    source: { x: 0, y: 3, dir: W },
    goal: { x: 4, y: 1, dir: E },
    stars: [],
    blockers: [],
    intro: "Slide the acetate sheets until the route connects from the left stamp to the right stamp.",
    sheets: [
      sheet("amber", "Amber", "#e9a64d", "#7a3d0a", { x: -2, y: 1, rot: 0 }, { x: 0, y: 0, rot: 0 }, [
        "00000",
        "00000",
        "00000",
        "2A900",
        "00000",
      ]),
      sheet("blue", "Blue", "#7ac6d9", "#17384a", { x: 2, y: -1, rot: 0 }, { x: 0, y: 0, rot: 0 }, [
        "00000",
        "006A8",
        "00500",
        "00000",
        "00000",
      ]),
    ],
  },
  {
    id: 2,
    title: "Quarter Turn",
    size: 5,
    source: { x: 0, y: 2, dir: W },
    goal: { x: 4, y: 4, dir: E },
    stars: [],
    blockers: [],
    intro: "Rotate the sheets as well as moving them. The line must still be perfectly matched.",
    sheets: [
      sheet("rose", "Rose", "#ee8ea5", "#5b1730", { x: -1, y: -1, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "00000",
        "00000",
        "2AC00",
        "00000",
        "00000",
      ]),
      sheet("mint", "Mint", "#7dd3b1", "#164535", { x: 1, y: 2, rot: 3 }, { x: 0, y: 0, rot: 0 }, [
        "00000",
        "00000",
        "00000",
        "003AC",
        "00001",
      ]),
    ],
  },
  {
    id: 3,
    title: "Star Margin",
    size: 5,
    source: { x: 0, y: 4, dir: W },
    goal: { x: 4, y: 0, dir: E },
    stars: [{ x: 2, y: 2 }],
    blockers: [],
    intro: "Stars are mandatory checkpoints. The route is only complete if it passes through all of them.",
    sheets: [
      sheet("gold", "Gold", "#f2c14e", "#6a4700", { x: -2, y: 0, rot: 2 }, { x: 0, y: 0, rot: 0 }, [
        "00000",
        "00000",
        "00500",
        "00500",
        "2A900",
      ]),
      sheet("violet", "Violet", "#cfa9f0", "#43245d", { x: 2, y: 0, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "006A8",
        "00500",
        "00000",
        "00000",
        "00000",
      ]),
    ],
  },
  {
    id: 4,
    title: "Blind Corner",
    size: 5,
    source: { x: 0, y: 1, dir: W },
    goal: { x: 4, y: 3, dir: E },
    stars: [{ x: 2, y: 0 }],
    blockers: [{ x: 2, y: 2 }],
    intro: "Ink blots are dead cells. Route around them without leaving any dangling marks.",
    sheets: [
      sheet("copper", "Copper", "#d49569", "#623418", { x: -1, y: -2, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "6AA00",
        "10000",
        "00000",
        "00000",
        "00000",
      ]),
      sheet("teal", "Teal", "#72c3ba", "#144943", { x: 1, y: 1, rot: 2 }, { x: 0, y: 0, rot: 0 }, [
        "000AC",
        "00005",
        "00005",
        "00001",
        "00000",
      ]),
      sheet("plum", "Plum", "#c38ad8", "#49185d", { x: 2, y: -1, rot: 3 }, { x: 0, y: 0, rot: 0 }, [
        "00A00",
        "00000",
        "00000",
        "00000",
        "00000",
      ]),
    ],
  },
  {
    id: 5,
    title: "Overhang",
    size: 6,
    source: { x: 0, y: 5, dir: W },
    goal: { x: 5, y: 0, dir: E },
    stars: [{ x: 1, y: 2 }, { x: 4, y: 2 }],
    blockers: [{ x: 3, y: 4 }],
    intro: "Not every useful part of a sheet lives inside the frame. Leave some of it hanging into the margins.",
    sheets: [
      sheet("amber", "Amber", "#e5ad5e", "#6f430d", { x: -2, y: 1, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "000000",
        "6AA000",
        "500000",
        "500000",
        "100000",
      ]),
      sheet("cyan", "Cyan", "#85cce2", "#17465c", { x: 1, y: -2, rot: 3 }, { x: 0, y: 0, rot: 0 }, [
        "000060",
        "000050",
        "000090",
        "000000",
        "000000",
        "000000",
      ]),
      sheet("peony", "Peony", "#f0a2b1", "#6a2036", { x: 2, y: 2, rot: 2 }, { x: 0, y: 0, rot: 0 }, [
        "000008",
        "000000",
        "000A00",
        "000000",
        "000000",
        "000000",
      ]),
    ],
  },
  {
    id: 6,
    title: "False Trails",
    size: 6,
    source: { x: 0, y: 2, dir: W },
    goal: { x: 5, y: 5, dir: E },
    stars: [{ x: 3, y: 1 }, { x: 2, y: 4 }],
    blockers: [{ x: 1, y: 1 }, { x: 4, y: 3 }],
    intro: "Longer routes punish almost-correct answers. Check every join before you commit.",
    sheets: [
      sheet("olive", "Olive", "#b1c46f", "#394b0e", { x: -1, y: 0, rot: 2 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "000600",
        "2AA900",
        "000000",
        "000000",
        "000000",
      ]),
      sheet("sky", "Sky", "#89b8ff", "#183469", { x: 2, y: -1, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "0000AC",
        "000005",
        "000005",
        "000009",
        "000000",
      ]),
      sheet("mulberry", "Mulberry", "#d09cda", "#4e1d56", { x: 1, y: 2, rot: 3 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "000000",
        "000000",
        "000000",
        "006AA0",
        "003AA8",
      ]),
    ],
  },
  {
    id: 7,
    title: "Parallax",
    size: 6,
    source: { x: 0, y: 4, dir: W },
    goal: { x: 5, y: 1, dir: E },
    stars: [{ x: 1, y: 4 }, { x: 2, y: 0 }, { x: 4, y: 2 }],
    blockers: [{ x: 3, y: 2 }],
    intro: "Several sheets can look close at once. The right answer still needs a single uninterrupted route.",
    sheets: [
      sheet("saffron", "Saffron", "#eab15d", "#68400d", { x: -2, y: 0, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "000000",
        "000000",
        "050000",
        "290000",
        "000000",
      ]),
      sheet("glass", "Glass", "#9fd8df", "#1d4255", { x: 2, y: -2, rot: 2 }, { x: 0, y: 0, rot: 0 }, [
        "06AA00",
        "050000",
        "050000",
        "000000",
        "000000",
        "000000",
      ]),
      sheet("ruby", "Ruby", "#ee8d8a", "#63181a", { x: 1, y: 1, rot: 3 }, { x: 0, y: 0, rot: 0 }, [
        "0000C0",
        "000054",
        "000039",
        "000000",
        "000000",
        "000000",
      ]),
      sheet("lilac", "Lilac", "#d8b6f1", "#482262", { x: 0, y: 2, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "000A00",
        "000000",
        "000000",
        "000000",
        "000000",
        "000000",
      ]),
    ],
  },
  {
    id: 8,
    title: "Master Sheet",
    size: 6,
    source: { x: 0, y: 5, dir: W },
    goal: { x: 5, y: 0, dir: E },
    stars: [{ x: 2, y: 5 }, { x: 3, y: 2 }, { x: 4, y: 1 }],
    blockers: [{ x: 2, y: 4 }, { x: 4, y: 4 }],
    intro: "The final route asks for everything at once: careful rotation, exact alignment, and using the frame edges on purpose.",
    sheets: [
      sheet("amber", "Amber", "#ebb164", "#6f430d", { x: -2, y: 0, rot: 2 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "000000",
        "000000",
        "000000",
        "000000",
        "2AA000",
      ]),
      sheet("tide", "Tide", "#8ec9de", "#17465c", { x: 2, y: -1, rot: 3 }, { x: 0, y: 0, rot: 0 }, [
        "000000",
        "000000",
        "000000",
        "000500",
        "000500",
        "000000",
      ]),
      sheet("orchid", "Orchid", "#d7a1e2", "#4b1c58", { x: 1, y: 2, rot: 1 }, { x: 0, y: 0, rot: 0 }, [
        "000060",
        "000050",
        "000690",
        "000000",
        "000000",
        "000000",
      ]),
      sheet("mint", "Mint", "#88d3b3", "#164535", { x: -1, y: -2, rot: 0 }, { x: 0, y: 0, rot: 0 }, [
        "000008",
        "000000",
        "000000",
        "000000",
        "000000",
        "000900",
      ]),
    ],
  },
];

export const bit = { N, E, S, W };
