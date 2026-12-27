export const shortHeight = 740;

// Shared with the embedded Moonrise renderer. Work in CSS pixels, using the same projected venue
// as the dance floor. Reserve two lines even on a short opening question.
export function boothSlot(center, speakerX, scale, w, h, width, height, sheet, cardTop) {
  const left = speakerX < center.x;
  const space = Math.max(63, height);
  if (sheet) {
    // Aim at the table, not the changing speaker. The brass floor ends at
    // +62.65 and the circular DJ light reaches -84 in venue coordinates.
    const table = center.x + (left ? -58 : 58) * scale;
    const x = Math.max(8, Math.min(w - width - 8, Math.round(table - width / 2)));
    const below = Math.ceil(center.y + 62.65 * scale) + 11;
    const above = Math.floor(center.y - 84 * scale) - 10 - space;
    if (width > w - 16) return;
    for (const y of [below, above]) {
      if (y >= 128 && y + space <= cardTop - 6) return {x, y, side:0};
    }
  } else {
    // Align the tail with the outside edge of the booth at shoulder height.
    const offset = Math.ceil(86.65 * scale) + 14;
    const x = Math.round(center.x) + (left ? -offset - width : offset);
    const y = Math.round(center.y - space / 2);
    const floor = x + width > w - 392 ? h - 210 : h - 98;
    if (x >= 8 && x + width <= w - 8 && y >= 160 && y + space <= floor)
      return {x, y, side:left ? 1 : -1};
  }
}
