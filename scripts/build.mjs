import { build } from "vite";
import { minify } from "html-minifier-terser";
import sharp from "sharp";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";

await build();

const htmlPath = "dist/index.html";
const html = await readFile(htmlPath, "utf8");
await writeFile(
  htmlPath,
  await minify(html, {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeEmptyAttributes: true,
    useShortDoctype: true,
    minifyCSS: true,
    minifyJS: true,
  }),
);

// Optimize PNG assets losslessly (important for pixel-art sprites).
async function copyAssets(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const source = join(directory, entry.name);
    const target = join("dist", relative(".", source));
    if (entry.isDirectory()) {
      await mkdir(target, { recursive: true });
      await copyAssets(source);
    } else if (entry.isFile()) {
      await mkdir(join(target, ".."), { recursive: true });
      if (entry.name.toLowerCase().endsWith(".png")) {
        await sharp(source)
          .png({ compressionLevel: 9, effort: 10 })
          .toFile(target);
      } else {
        await cp(source, target);
      }
    }
  }
}

await copyAssets("assets");
await writeFile("dist/.nojekyll", "");
console.log("Production site built in dist/");
