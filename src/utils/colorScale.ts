export function dbaToColor(dba: number): string {
  if (dba < 45) return '#16a34a'
  if (dba < 60) return '#eab308'
  if (dba < 75) return '#f97316'
  return '#dc2626'
}