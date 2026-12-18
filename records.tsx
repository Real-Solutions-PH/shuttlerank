// Fictional completed doubles games. All court and profile aggregates use the same log.
export const players = [
  "Ana Reyes",
  "Ben Santos",
  "Carlo Lim",
  "Bea Cruz",
  "Nico Tan",
  "Jo Garcia",
  "Luis Yu",
  "Sam Lee",
  "Pat Go",
  "Mia Chua",
  "Jules Sy",
  "Em Cruz",
];
const games = Array.from({ length: 12 }, (_, court) =>
  Array.from({ length: 4 }, (_, visit) =>
    Array.from({ length: 2 + (visit % 2) }, (_, round) => {
      const side = [
        court,
        (court + 1) % 12,
        (court + 2 + visit) % 12,
        (court + 7 + visit) % 12,
      ];
      const partner = 1 + round;
      [side[1], side[partner]] = [side[partner], side[1]];
      const win = (court * 7 + visit * 3 + round * 5) % 11 < 6;
      const score = 12 + ((court * 3 + round + visit) % 8);
      return {
        court,
        side,
        days: 1 + visit * 13 + court,
        points: win ? [21, score] : [score, 21],
      };
    }),
  ),
)
  .flat(2)
  .sort((a, b) => a.days - b.days);
export const records = players.map((name, id) => {
  const history = games
    .filter((g) => g.side.includes(id))
    .map((g) => {
      const half = g.side.indexOf(id) < 2 ? 0 : 1;
      return {
        ...g,
        partner: g.side.slice(half * 2, half * 2 + 2).find((p) => p !== id)!,
        opponents: g.side.slice(2 - half * 2, 4 - half * 2),
        mine: g.points[half],
        theirs: g.points[1 - half],
      };
    });
  const wins = history.filter((g) => g.mine > g.theirs).length;
  const sites = players
    .map((_, court) => {
      const here = history.filter((g) => g.court === court);
      return {
        court,
        count: here.length,
        visits: new Set(here.map((g) => g.days)).size,
      };
    })
    .filter((s) => s.count)
    .sort((a, b) => b.count - a.count);
  return {
    name,
    id,
    history,
    wins,
    sites,
    rating:
      1500 +
      Math.round((200 * (wins - history.length / 2)) / (history.length + 10)),
  };
});
export const ladder = [...records].sort((a, b) => b.rating - a.rating);
