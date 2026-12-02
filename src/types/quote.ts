export interface ExtractedQuote {
  rent: number | null;
  area: number | null;
  transfer: number | null;
  depositMonths: number | null;
  prepaidMonths: number | null;
  property: number | null;
  highlights: string[];
  rawSummary: string;
}
