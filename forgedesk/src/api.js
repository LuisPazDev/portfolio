export default {
  async fetch(req, env) {
    const url = new URL(req.url),
      path = url.pathname;
    const json = (obj, status = 200, headers = {}) =>
      Response.json(obj, {
        status,
        headers: { "Cache-Control": "no-store", ...headers },
      });
    if (!path.startsWith("/api/")) {
      const key = path === "/" ? "index.html" : path.slice(1);
      if (!Object.hasOwn(files, key))
        return new Response("Not found", { status: 404 });
      return new Response(files[key], {
        headers: {
          "Content-Type":
            (key.endsWith("html")
              ? "text/html"
              : key.endsWith("css")
                ? "text/css"
                : "text/javascript") + "; charset=utf-8",
          "Content-Security-Policy":
            "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-cache",
        },
      });
    }
    const db = env.DB,
      now = Date.now();
    const key = req.headers
      .get("cookie")
      ?.match(/(?:^|; *)fd33=([a-f0-9-]{36})(?:;|$)/)?.[1];
    let row =
      key &&
      (await db
        .prepare("SELECT * FROM workspace WHERE id=? AND expires>?")
        .bind(key, now)
        .first());
    if (req.method === "GET" && path === "/api/workspace") {
      if (row)
        return json({ state: JSON.parse(row.body), version: row.version });
      const id = crypto.randomUUID(),
        s = fresh();
      await db
        .prepare("DELETE FROM workspace WHERE expires<=?")
        .bind(now)
        .run();
      await db
        .prepare("INSERT INTO workspace VALUES(?,1,?,?)")
        .bind(id, JSON.stringify(s), now + 86400000)
        .run();
      return json({ state: s, version: 1 }, 200, {
        "set-cookie":
          "fd33=" +
          id +
          "; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400" +
          (url.protocol === "https:" ? "; Secure" : ""),
      });
    }
    if (!row)
      return json(
        { error: "Session unavailable. Reload with cookies enabled." },
        401,
      );
    const s = JSON.parse(row.body);
    if (req.method === "GET" && path === "/api/crm")
      return json(
        s.jobs.map((j) => ({
          account: clients[j.client],
          owner: owners[j.owner || 0],
          reference: j.id,
          stage: j.stage,
          amountCents: j.total,
          currency: "USD",
        })),
      );
    if (req.method !== "POST" || path !== "/api/actions")
      return json({ error: "Unknown route" }, 404);
    if (
      req.headers.get("origin") !== url.origin ||
      req.headers.get("content-type") !== "application/json"
    )
      return json({ error: "Origin denied" }, 403);
    if (!/^[0-9]{1,4}$/.test(req.headers.get("content-length") || ""))
      return json({ error: "Invalid size" }, 413);
    let a;
    try {
      a = await req.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    if (a?.version !== row.version || a?.scope !== s.scope)
      return json(
        { error: "Changed in another tab. Reload before continuing." },
        409,
      );
    if (s.history.filter((x) => now - x.at < 10000).length >= 24)
      return json({ error: "Wait ten seconds." }, 429);
    let note;
    try {
      if (a.op === "reset") {
        Object.assign(s, fresh());
        note = "Samples restored";
      } else note = change(s, a);
    } catch (e) {
      return json({ error: e.message }, 422);
    }
    s.history.unshift({ at: now, note });
    s.history.length = Math.min(s.history.length, 100);
    const res = await db
      .prepare(
        "UPDATE workspace SET body=?,version=version+1 WHERE id=? AND version=? AND expires>?",
      )
      .bind(JSON.stringify(s), key, row.version, Date.now())
      .run();
    if (!res.meta.changes)
      return json({ error: "Reload before continuing." }, 409);
    return json({ state: s, version: row.version + 1, note });
  },
};
