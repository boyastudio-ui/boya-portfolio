const ALLOW_PUBLIC_PATHS_PREFIX = "/api/";
const PROTECTED_WRITE = [/^admin\//, /^worker\.js$/, /^wrangler\.jsonc$/, /^\.assetsignore$/, /^\.gitignore$/, /^\.git\//, /^\.github\//, /^package(-lock)?\.json$/, /^node_modules\//];
const MAX_BODY_BYTES = 60 * 1024 * 1024;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(ALLOW_PUBLIC_PATHS_PREFIX)) return env.ASSETS.fetch(request);
    try {
      const user = await authenticate(request, env, url);
      if (!user) return json({ error: "unauthorized" }, 401);
      if (url.pathname === "/api/me") return json({ email: user });
      if (url.pathname === "/api/file" && request.method === "GET") return await readFile(url, env);
      if (url.pathname === "/api/commit" && request.method === "POST") return await commit(request, env, user);
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: String(e.message || e) }, e.status || 500);
    }
  },
};

async function authenticate(request, env, url) {
  if (env.ALLOW_LOCAL === "1" && ["localhost", "127.0.0.1"].includes(url.hostname)) return "local";
  if (!env.TEAM_DOMAIN || !env.POLICY_AUD) return null;
  const cookie = /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(request.headers.get("cookie") || "");
  const token = request.headers.get("cf-access-jwt-assertion") || (cookie && cookie[1]);
  if (!token) return null;
  return verifyJwt(token, env);
}

const b64urlToBytes = s => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "="));
  return Uint8Array.from(b, c => c.charCodeAt(0));
};
const b64urlToText = s => new TextDecoder().decode(b64urlToBytes(s));

async function verifyJwt(token, env) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header, payload;
  try { header = JSON.parse(b64urlToText(parts[0])); payload = JSON.parse(b64urlToText(parts[1])); } catch { return null; }
  if (header.alg !== "RS256") return null;
  const certs = await fetch(`https://${env.TEAM_DOMAIN}/cdn-cgi/access/certs`, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!certs.ok) return null;
  const jwk = (await certs.json()).keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!valid) return null;
  const now = Date.now() / 1000;
  if (!payload.exp || payload.exp < now) return null;
  if (payload.nbf && payload.nbf > now + 60) return null;
  if (payload.iss !== `https://${env.TEAM_DOMAIN}`) return null;
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.POLICY_AUD)) return null;
  const email = (payload.email || "").toLowerCase();
  const allowed = (env.ALLOWED_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
  if (allowed.length && !allowed.includes(email)) return null;
  return email || "access-user";
}

function cleanPath(path) {
  if (typeof path !== "string" || !path || path.length > 300) throw new HttpError(400, "bad path");
  if (path.startsWith("/") || path.includes("\\") || /(^|\/)\.\.?(\/|$)/.test(path) || /[\u0000-\u001f]/.test(path)) throw new HttpError(400, "bad path");
  return path;
}

function github(env, method, path, body, accept = "application/vnd.github+json") {
  if (!env.GITHUB_TOKEN) throw new HttpError(500, "GITHUB_TOKEN is not set");
  return fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept,
      "user-agent": "boya-admin",
      "x-github-api-version": "2022-11-28",
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function ghJson(env, method, path, body) {
  const res = await github(env, method, path, body);
  if (!res.ok) throw new HttpError(res.status === 404 ? 404 : 502, `github ${method} ${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function readFile(url, env) {
  const path = cleanPath(url.searchParams.get("path"));
  const res = await github(env, "GET", `/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(env.GITHUB_BRANCH || "main")}`, null, "application/vnd.github.raw+json");
  if (res.status === 404) throw new HttpError(404, "not found");
  if (!res.ok) throw new HttpError(502, `github read failed: ${res.status}`);
  return new Response(res.body, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } });
}

async function commit(request, env, user) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY_BYTES) throw new HttpError(413, "request too large");
  const body = await request.json();
  const files = Array.isArray(body.files) ? body.files : [];
  const deletes = Array.isArray(body.deletes) ? body.deletes : [];
  if (!files.length && !deletes.length) throw new HttpError(400, "nothing to commit");
  if (files.length + deletes.length > 300) throw new HttpError(400, "too many files");
  const message = String(body.message || "Update from admin").slice(0, 200);
  for (const p of [...files.map(f => f.path), ...deletes]) {
    cleanPath(p);
    if (PROTECTED_WRITE.some(re => re.test(p))) throw new HttpError(403, `path is protected: ${p}`);
  }

  const branch = env.GITHUB_BRANCH || "main";
  const ref = await ghJson(env, "GET", `/git/ref/heads/${branch}`);
  const parent = await ghJson(env, "GET", `/git/commits/${ref.object.sha}`);

  const tree = [];
  for (const f of files) {
    const payload = f.base64 != null ? { content: f.base64, encoding: "base64" } : { content: String(f.text ?? ""), encoding: "utf-8" };
    const blob = await ghJson(env, "POST", "/git/blobs", payload);
    tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  for (const p of deletes) tree.push({ path: p, mode: "100644", type: "blob", sha: null });

  const newTree = await ghJson(env, "POST", "/git/trees", { base_tree: parent.tree.sha, tree });
  const who = { name: user, email: user.includes("@") ? user : "admin@boya-studio-ai.com" };
  const created = await ghJson(env, "POST", "/git/commits", { message: `${message}\n\nCo-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`, tree: newTree.sha, parents: [ref.object.sha], author: who });
  await ghJson(env, "PATCH", `/git/refs/heads/${branch}`, { sha: created.sha, force: false });
  return json({ commit: created.sha, files: files.length, deletes: deletes.length });
}
