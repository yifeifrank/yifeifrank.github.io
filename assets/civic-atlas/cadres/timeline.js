// Public career rows carry [organization, title, start, end, startBasis, endBasis, urls].
// Dates use ISO year, month or day precision. Never infer a day or a missing boundary.
export function arrangeCareer(records, newest = false) {
  const dated = [],
    undated = [],
    conflicts = [];
  for (const record of records) {
    const [, , start, end] = record;
    const precision = Math.min(start.length, end.length);
    if (!start && !end) undated.push(record);
    else if (start.slice(0, precision) > end.slice(0, precision)) conflicts.push(record);
    else dated.push(record);
  }
  dated.sort(([, , aStart, aEnd], [, , bStart, bEnd]) => {
    const a = aStart || aEnd,
      b = bStart || bEnd;
    // For a shared transition date, put the departing role before the new one.
    // Preserve input order when neither role can be placed more precisely.
    const cmp = a < b ? -1 : a > b ? 1 : Number(!!aStart) - Number(!!bStart);
    return newest ? -cmp : cmp;
  });
  return { dated, undated, conflicts };
}

export function careerDates([, , start, end, startBasis, endBasis]) {
  const label = (v, basis) => v + (basis === "source_explicit" ? "" : " (est.)");
  if (!start) return end ? "Ended " + label(end, endBasis) : "";
  if (!end) return "Started " + label(start, startBasis);
  return label(start, startBasis) + " – " + label(end, endBasis);
}
