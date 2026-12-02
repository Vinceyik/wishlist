import type { Item } from "./types";

const REPO = process.env.GITHUB_REPO || "Vinceyik/wishlist";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const ITEMS_PATH = "data/items.json";
const API = "https://api.github.com";

/** Served by app/photos/[file]: local file in dev, raw.githubusercontent in prod. */
export const photoUrl = (file?: string) => (file ? `/photos/${file}` : undefined);

function headers(token?: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

/** Local dev reads the checked-out file; production reads the public repo. */
function localItems(): Item[] | null {
  if (process.env.NODE_ENV === "production" && !process.env.USE_LOCAL_DATA) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    return JSON.parse(fs.readFileSync("data/items.json", "utf8")) as Item[];
  } catch {
    return null;
  }
}

/** Public repo: read straight from raw, no token, always fresh. */
export async function getItems(): Promise<Item[]> {
  const local = localItems();
  if (local) return local;
  const url = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${ITEMS_PATH}?t=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`read items failed: ${res.status}`);
  const data = (await res.json()) as Item[];
  return Array.isArray(data) ? data : [];
}

export async function getItem(id: string): Promise<Item | undefined> {
  const items = await getItems();
  return items.find((i) => i.id === id);
}

async function fileSha(path: string, token: string): Promise<string | undefined> {
  const res = await fetch(`${API}/repos/${REPO}/contents/${path}?ref=${BRANCH}`, {
    headers: headers(token),
    cache: "no-store",
  });
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`sha lookup failed: ${res.status}`);
  const json = (await res.json()) as { sha: string };
  return json.sha;
}

async function putFile(
  path: string,
  contentBase64: string,
  message: string,
  token: string,
): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const sha = await fileSha(path, token);
    const res = await fetch(`${API}/repos/${REPO}/contents/${path}`, {
      method: "PUT",
      headers: { ...headers(token), "Content-Type": "application/json" },
      body: JSON.stringify({ message, content: contentBase64, branch: BRANCH, ...(sha ? { sha } : {}) }),
    });
    if (res.ok) return;
    if (res.status === 409 || res.status === 422) {
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      continue;
    }
    const text = await res.text();
    throw new Error(`write ${path} failed: ${res.status} ${text.slice(0, 200)}`);
  }
  throw new Error(`write ${path} failed after retries`);
}

export async function putItems(items: Item[], token: string, message: string): Promise<void> {
  const body = Buffer.from(JSON.stringify(items, null, 1) + "\n", "utf8").toString("base64");
  await putFile(ITEMS_PATH, body, message, token);
}

export async function putPhoto(id: string, jpegBase64: string, token: string): Promise<string> {
  const file = `${id}.jpg`;
  await putFile(`data/photos/${file}`, jpegBase64, `photo: ${id}`, token);
  return file;
}

export async function upsertItem(item: Item, token: string): Promise<void> {
  const items = await getItems();
  const i = items.findIndex((x) => x.id === item.id);
  if (i >= 0) items[i] = item;
  else items.unshift(item);
  await putItems(items, token, `${i >= 0 ? "update" : "add"}: ${item.brand} ${item.name}`);
}

export async function deleteItem(id: string, token: string): Promise<void> {
  const items = await getItems();
  const next = items.filter((x) => x.id !== id);
  await putItems(next, token, `remove: ${id}`);
}
