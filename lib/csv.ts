import Papa from 'papaparse';

export async function fetchCSV<T=any>(url: string): Promise<T[]> {
  const text = await (await fetch(url, { cache: "no-store" })).text();
  const out: T[] = [];
  Papa.parse<T>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader(h) { return h.trim(); },
    transform(v) { return typeof v === "string" ? v.trim() : v; },
    complete(res) { out.push(...(res.data as T[])); }
  });
  return out;
}
