import type { ExtractedQuote } from "../types/quote.ts";

// 确定性文字提取，不读取图片、不补造查不到的数字。
export function parseQuoteText(raw: string): ExtractedQuote {
  const text = raw.trim();
  const number = "([0-9]+(?:,[0-9]{3})*(?:\\.[0-9]+)?)\\s*(万)?";
  const money = (label: string): number | null => {
    const match = text.match(
      new RegExp(label + "\\s*[:：为是约￥¥]*\\s*" + number),
    );
    if (!match) return null;
    const after = text.slice(
      (match.index ?? 0) + match[0].length,
      (match.index ?? 0) + match[0].length + 8,
    );
    if (/^\s*(?:元)?\s*(?:\/|每|一)?\s*(?:年|天|日)/.test(after)) return null;
    const value = Number(match[1].replaceAll(",", "")) * (match[2] ? 10000 : 1);
    return Number.isFinite(value) && value <= 1e9 ? Math.round(value) : null;
  };
  let rent = money("(?:每月租金|月租金?|租金|房租)");
  if (rent === null) {
    const monthly = text.match(
      new RegExp("(?:^|[，,；;\\s])" + number + "\\s*元?\\s*(?:/月|每月)"),
    );
    if (monthly)
      rent = Number(monthly[1].replaceAll(",", "")) * (monthly[2] ? 10000 : 1);
    if (rent !== null && rent > 1e9) rent = null;
  }
  const areaMatch = text.match(
    /(?:^|[^\d.\-])(\d+(?:\.\d+)?)\s*(?:㎡|平(?:米|方)?|m²|m2)/i,
  );
  const areaValue = areaMatch ? Number(areaMatch[1]) : null;
  const area =
    areaValue !== null && areaValue > 0 && areaValue <= 1e9 ? areaValue : null;
  const noTransfer = /(?:^|[，,。；;\s])(?:无|免)转让费/.test(text);
  const transfer = noTransfer ? 0 : money("转让费");
  const property = money("物业(?:费)?(?:每月)?");
  const cn: Record<string, number> = {
    零: 0,
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
  };
  const toMonths = (value: string): number | null => {
    const parts = value.split("十");
    const n = /^\d+$/.test(value)
      ? Number(value)
      : parts.length === 2
        ? (cn[parts[0]] ?? 1) * 10 + (cn[parts[1]] ?? 0)
        : cn[value];
    return Number.isInteger(n) && n >= 0 && n <= 36 ? n : null;
  };
  const terms = text.match(
    /押\s*([零一二两三四五六七八九十\d]{1,3})\s*付\s*([零一二两三四五六七八九十\d]{1,3})/,
  );
  return {
    rent,
    area,
    transfer,
    property,
    depositMonths: terms ? toMonths(terms[1]) : null,
    prepaidMonths: terms ? toMonths(terms[2]) : null,
    highlights: [
      ...(/排烟|油烟/.test(text) ? ["提及排烟，需另行核实"] : []),
      ...(/上下水|给排水/.test(text) ? ["提及上下水，需另行核实"] : []),
    ],
    rawSummary: text,
  };
}
