// Informed baseline: open fields until the reading zone shows, mark it, then file the call
// whose condition matches the reading-zone finding. Artifact fields are never marked.
export function chooseAction({ observation: o, legal }) {
  const can = new Set(legal.map(({ id }) => id));
  if (o.review) return 'next';
  const reading = o.zones.indexOf(0);
  if (o.tagged !== -1) {
    const finding = o.findings[o.tagged];
    const j = o.options.indexOf(finding);
    if (can.has('accuse-' + j)) return 'accuse-' + j;
    return 'wait';
  }
  if (reading !== -1 && can.has('link-' + reading)) return 'link-' + reading;
  for (const i of [0, 1, 2, 3]) if (can.has('inspect-' + i)) return 'inspect-' + i;
  return 'wait';
}
