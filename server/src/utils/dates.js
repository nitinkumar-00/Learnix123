const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata UTC+05:30

function toIstDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return new Date(d.getTime() + IST_OFFSET_MS);
}

function getIstDateString(date = new Date()) {
  const ist = toIstDate(date);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftDateString(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDayIndex(dateStr = getIstDateString()) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utcMs = Date.UTC(y, m - 1, d);
  return Math.floor(utcMs / 86400000);
}

function getDateRangeStrings(days, endDateStr = getIstDateString()) {
  const dates = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    dates.push(shiftDateString(endDateStr, -i));
  }
  return dates;
}

function calculateStreaks(activeDatesSet, todayStr = getIstDateString()) {
  if (!activeDatesSet || activeDatesSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const sorted = Array.from(activeDatesSet).sort();
  let longestStreak = 0;
  let running = 0;
  let prev = null;

  for (const dateStr of sorted) {
    if (prev && shiftDateString(prev, 1) === dateStr) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prev = dateStr;
  }

  // Current streak counts backwards from today if active today, else from yesterday if active yesterday
  let currentStreak = 0;
  let cursor = activeDatesSet.has(todayStr)
    ? todayStr
    : activeDatesSet.has(shiftDateString(todayStr, -1))
      ? shiftDateString(todayStr, -1)
      : null;

  while (cursor && activeDatesSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateString(cursor, -1);
  }

  return { currentStreak, longestStreak };
}

module.exports = {
  getIstDateString,
  shiftDateString,
  getDayIndex,
  getDateRangeStrings,
  calculateStreaks,
};
