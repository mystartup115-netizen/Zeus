import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import test from "node:test";
import { createApp } from "../src/app";

async function withServer(run: (origin: string) => Promise<void>) {
  const server: Server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("GET /api/v1/health returns the agreed response", async () => {
  await withServer(async (origin) => {
    const response = await fetch(`${origin}/api/v1/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
    assert.equal(response.headers.get("content-type")?.includes("application/json"), true);
  });
});

test("unknown endpoint returns a JSON 404", async () => {
  await withServer(async (origin) => {
    const response = await fetch(`${origin}/api/v1/does-not-exist`);
    assert.equal(response.status, 404);
    const body = (await response.json()) as { success?: boolean; error?: { code?: string } };
    assert.equal(body.success, false);
    assert.equal(body.error?.code, "NOT_FOUND");
  });
});

test("malformed JSON returns a JSON 400", async () => {
  await withServer(async (origin) => {
    const response = await fetch(`${origin}/api/v1/health`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(response.status, 400);
    const body = (await response.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, "INVALID_JSON");
  });
});
