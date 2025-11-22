export function displayImo(imo?: string): string {
  if (!imo) return '';
  return imo.replace(/^IMO\s*/i, '');
}
