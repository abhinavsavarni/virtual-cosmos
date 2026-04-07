const palette = ['#38bdf8', '#f97316', '#a3e635', '#f472b6', '#facc15', '#60a5fa'];

export const pickAvatarColor = (seed: string) => {
  const total = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palette[total % palette.length];
};

export const buildDisplayName = () => {
  const suffix = Math.floor(Math.random() * 900 + 100);
  return `Explorer-${suffix}`;
};
