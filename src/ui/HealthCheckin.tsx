// Mood face drawing (used by the Today list, the day pop-up and reports).

/** Simple line face: 1 = sad .. 5 = big smile. */
export function MoodFace({ level, size = 22 }: { level: number; size?: number }) {
  const mouth = ['M8 16.5c1.8-2 6.2-2 8 0', 'M8.5 16c1.6-1 5.4-1 7 0', 'M8.5 15.5h7', 'M8.5 14.8c1.6 1.2 5.4 1.2 7 0', 'M8 14.2c1.8 2.4 6.2 2.4 8 0'][level - 1];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r=".9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r=".9" fill="currentColor" stroke="none" />
      <path d={mouth} />
    </svg>
  );
}
