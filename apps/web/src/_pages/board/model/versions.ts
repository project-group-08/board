export type BoardVersion = {
  id: string;
  createdAt: Date;
  author: string;
};

function daysAgo(days: number, hours: number, minutes: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

const fakeVersions: readonly BoardVersion[] = [
  { id: "v5", createdAt: daysAgo(0, 9, 58), author: "Андрей" },
  { id: "v4", createdAt: daysAgo(1, 18, 40), author: "Екатерина" },
  { id: "v3", createdAt: daysAgo(23, 14, 20), author: "Никита" },
  { id: "v2", createdAt: daysAgo(24, 11, 5), author: "Андрей" },
  { id: "v1", createdAt: daysAgo(26, 16, 30), author: "Никита" },
];

export function useBoardVersions(): readonly BoardVersion[] {
  return fakeVersions;
}
