import offersCsv from "../data/offers.csv?raw";
import type { Offer } from "./types";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const num = (value: string): number => (value === "" ? 0 : Number(value));
const nullableNum = (value: string): number | null =>
  value === "" ? null : Number(value);

export function parseOffers(csv: string): Offer[] {
  const [header, ...rows] = parseCsv(csv);
  if (!header) return [];
  const index = new Map(header.map((name, i) => [name, i]));
  const get = (row: string[], name: string) => row[index.get(name) ?? -1] ?? "";

  return rows
    .filter((row) => row.length > 1)
    .map((row) => ({
      shop: get(row, "shop"),
      vendor: get(row, "vendor"),
      orderable: get(row, "orderable") === "true",
      itemId: get(row, "item_id"),
      itemTh: get(row, "item_th"),
      itemEn: get(row, "item_en"),
      category: get(row, "category"),
      soldAs: get(row, "sold_as"),
      packG: num(get(row, "pack_g")),
      packCount: num(get(row, "pack_count")),
      packPriceThb: num(get(row, "pack_price_thb")),
      pricePer100gAsSold: num(get(row, "price_per_100g_as_sold")),
      pricePer100gEdible: num(get(row, "price_per_100g_edible")),
      energyKcalPer100g: num(get(row, "energy_kcal_per_100g")),
      proteinGPer100g: num(get(row, "protein_g_per_100g")),
      edibleYieldPct: num(get(row, "edible_yield_pct")),
      allergens: get(row, "allergens")
        .split(";")
        .map((a) => a.trim())
        .filter((a) => a && a !== "none"),
      pieceG: nullableNum(get(row, "piece_g")),
      mock: get(row, "mock") === "true",
      priceBasis: get(row, "price_basis"),
      sourceUrl: get(row, "source_url"),
      priceDate: get(row, "price_date"),
      note: get(row, "note"),
    }));
}

export const offers: Offer[] = parseOffers(offersCsv);
