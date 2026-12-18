export const SITE_URL: string
export function escapeXml(value: string): string
export function mergeUrlsetEntries(
  existingXml: string,
  generatedXml: string,
  label: string,
  options?: { preserveExisting?: boolean },
): string
export function extractUrlsetEntries(xml: string, label: string): {
  attributes: string
  entries: Array<{ url: string; xml: string }>
  byUrl: Map<string, { url: string; xml: string }>
}
export function createUrlset(entries: Array<{ url: string; xml: string }>, attributes: string): string
