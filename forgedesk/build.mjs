import fs from "node:fs";
const read = (f) => fs.readFileSync("src/" + f, "utf8");
const files = Object.fromEntries(
  ["index.html", "style.css", "logic.js", "app.js", "exports.js"].map((n) => [
    n,
    read(n),
  ]),
);
fs.mkdirSync("dist/server", { recursive: true });
fs.mkdirSync("dist/.openai", { recursive: true });
fs.cpSync("drizzle", "dist/drizzle", { recursive: true });

fs.writeFileSync(
  "dist/server/index.js",
  "const files=" +
    JSON.stringify(files) +
    ";\n" +
    read("logic.js") +
    "\n" +
    read("api.js"),
);
