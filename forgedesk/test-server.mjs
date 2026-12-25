import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "./dist/server/index.js";
const db = new DatabaseSync(process.env.DBFILE || ":memory:");
if (!db.prepare("SELECT name FROM sqlite_master WHERE name='workspace'").get())
  db.exec(readFileSync("./drizzle/0000_workspace.sql", "utf8"));
export const DB = {
  prepare: (sql) => ({
    bind: (...a) => ({
      first: () => db.prepare(sql).get(...a),
      run: () => ({ meta: db.prepare(sql).run(...a) }),
    }),
  }),
};
if (process.argv[1]?.endsWith("test-server.mjs"))
  createServer(async (req, res) => {
    try {
      let data = [];
      for await (const b of req) data.push(b);
      let r = await worker.fetch(
        new Request("http://127.0.0.1:9133" + req.url, {
          method: req.method,
          headers: req.headers,
          ...(data.length ? { body: Buffer.concat(data) } : {}),
        }),
        { DB },
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) {
      console.error(e);
      res.writeHead(500);
      res.end();
    }
  }).listen(9133, "127.0.0.1", () => console.log("http://127.0.0.1:9133"));
