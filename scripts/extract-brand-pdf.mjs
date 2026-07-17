import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pdf } from "pdf-to-img";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PDF = "c:\\Users\\Ujeeg\\Downloads\\Collaterals Design_SERAYA_easstudio_2026_Prev3.pdf";
const OUT = path.join(__dirname, "..", "apps", "admin-web", "public", "brand");

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const doc = await pdf(PDF, { scale: 2 });
  const files = [];
  let i = 1;
  for await (const image of doc) {
    const name = `page-${String(i).padStart(2, "0")}.png`;
    fs.writeFileSync(path.join(OUT, name), image);
    files.push(name);
    i++;
  }
  const meta = { source: PDF, pages: files.length, files };
  fs.writeFileSync(path.join(OUT, "palette.json"), JSON.stringify(meta, null, 2));
  console.log(JSON.stringify(meta, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
