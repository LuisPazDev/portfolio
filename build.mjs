import { build } from "esbuild";
for (const [source, output] of [
  ["app.jsx", "folio.js"],
  ["workspace.jsx", "lab.mjs"],
]) {
  await build({
    entryPoints: [source],
    bundle: true,
    minify: true,
    legalComments: "inline",
    outfile: output,
    define: { "process.env.NODE_ENV": '"production"' },
  });
}
