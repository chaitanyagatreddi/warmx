import { dailyRows } from "./daily-csv.ts";
import type { AccountReport } from "@/lib/warmx";

// ponytail: hand-built .xlsx (uncompressed zip + minimal XML) so it runs on Workers with no library.
// Upgrade to a real xlsx library only if we need charts or multiple sheets.

const esc = (v: unknown) =>
  String(v ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
const col = (i: number) => (i < 26 ? "" : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));

// Styles: 0 plain, 1 title, 2 header (white on orange), 3 grey (empty day), 4 link, 5 bold total
const STYLES = `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF9CA3AF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFF4500"/></patternFill></fill></fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="6"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf fontId="3" applyFont="1"/><xf fontId="4" applyFont="1"/><xf fontId="5" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function sheet(report: AccountReport, days: number, today: Date) {
  const [, ...data] = dailyRows(report, days, today);
  const links = data.map((r) => (r[6] ? String(r[6]).split(" ") : []));
  const maxLinks = Math.max(1, ...links.map((l) => l.length));
  const header = ["Date", "Posts", "Comments", "Upvotes", "Karma", "Subreddits", "Upvotes given", "Joined", ...Array.from({ length: maxLinks }, (_, i) => `Link ${i + 1}`)];
  const rels: string[] = [];
  const cell = (r: number, c: number, v: unknown, s = 0) =>
    typeof v === "number"
      ? `<c r="${col(c)}${r}" s="${s}"><v>${v}</v></c>`
      : `<c r="${col(c)}${r}" s="${s}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;

  const rows = [
    `<row r="1">${cell(1, 0, `orca by GoHook: u/${report.account.username}, ${data[0][0]} to ${data[data.length - 1][0]}`, 1)}</row>`,
    `<row r="2">${header.map((h, c) => cell(2, c, h, 2)).join("")}</row>`,
  ];
  const hyperlinks: string[] = [];
  data.forEach((d, i) => {
    const r = i + 3;
    const empty = d[1] === 0 && d[2] === 0;
    const s = empty ? 3 : 0;
    const cells = [...d.slice(0, 6), d[7], d[8]].map((v, c) => cell(r, c, v, s));
    links[i].forEach((url, j) => {
      const ref = `${col(8 + j)}${r}`;
      rels.push(url);
      hyperlinks.push(`<hyperlink ref="${ref}" r:id="rId${rels.length}"/>`);
      cells.push(cell(r, 8 + j, url, 4));
    });
    rows.push(`<row r="${r}">${cells.join("")}</row>`);
  });
  const sum = (c: number) => data.reduce((t, d) => t + Number(d[c]), 0);
  const t = data.length + 3;
  rows.push(`<row r="${t}">${cell(t, 0, "Total", 5)}${cell(t, 1, sum(1), 5)}${cell(t, 2, sum(2), 5)}${cell(t, 3, sum(3), 5)}${cell(t, 6, sum(7), 5)}</row>`);

  const widths = [12, 8, 11, 10, 9, 30, 14, 24, ...Array(maxLinks).fill(60)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData>${hyperlinks.length ? `<hyperlinks>${hyperlinks.join("")}</hyperlinks>` : ""}</worksheet>`;
  const relsXml = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels
    .map((u, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(u)}" TargetMode="External"/>`)
    .join("")}</Relationships>`;
  return { xml, relsXml };
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Stored (uncompressed) zip. Fine for a few hundred rows. */
function zip(files: [string, string][]) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), crc = crc32(d);
    const local = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length, 2]].forEach(([o, v, s]) =>
      s === 4 ? local.setUint32(o, v, true) : local.setUint16(o, v, true));
    const cen = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length, 2], [42, offset, 4]].forEach(([o, v, s]) =>
      s === 4 ? cen.setUint32(o, v, true) : cen.setUint16(o, v, true));
    parts.push(new Uint8Array(local.buffer), n, d);
    central.push(new Uint8Array(cen.buffer), n);
    offset += 30 + n.length + d.length;
  }
  const size = central.reduce((t, p) => t + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((t, p) => t + p.length, 0));
  let at = 0;
  for (const p of all) out.set(p, (at += p.length) - p.length);
  return out;
}

export function dailyXlsx(report: AccountReport, days: number, today = new Date()) {
  const { xml, relsXml } = sheet(report, days, today);
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  return zip([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Daily" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STYLES],
    ["xl/worksheets/sheet1.xml", xml],
    ["xl/worksheets/_rels/sheet1.xml.rels", relsXml],
  ]);
}
