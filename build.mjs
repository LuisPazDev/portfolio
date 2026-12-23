import { build } from "esbuild";
await build({
  entryPoints: ["app.jsx"],
  bundle: true,
  minify: true,
  legalComments: "inline",
  outfile: "folio.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
