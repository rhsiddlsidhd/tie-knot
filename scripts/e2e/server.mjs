// 로컬에서 playwright.config.ts의 webServer.env 값을 설정하고 node scripts/e2e/server.mjs를 먼저 실행한다.
// 테스트 실행 시 E2E_REUSE_SERVER=1로 이 서버를 재사용할 수 있다. CI에서는 무시한다.
import { spawn } from "node:child_process";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

import {
  APP_PORT,
  PORTONE_PORT,
  CONTROL_PORT,
} from "../../test/support/e2e/environment.mjs";
import {
  seedDatabase,
  resetDatabase,
  findOrder,
} from "../../test/support/e2e/database.mjs";
import { createControlServer } from "../../test/support/fake-servers/create-control-server.mjs";
import { createPortOneServer } from "../../test/support/fake-servers/create-port-one-server.mjs";

const isPortOneSmoke = process.env.PORTONE_SMOKE === "1";

if (isPortOneSmoke) {
  for (const name of [
    "PORTONE_STORE_ID",
    "PORTONE_CHANNEL_KEY",
    "PORTONE_API_SECRET",
  ]) {
    if (!process.env[name])
      throw new Error(`${name} is required when PORTONE_SMOKE=1`);
  }
}

const replSet = await MongoMemoryReplSet.create({
  replSet: { count: 1, storageEngine: "wiredTiger" },
});
const mongoUri = replSet.getUri("tie-knot-e2e");

await mongoose.connect(mongoUri);
await seedDatabase();

const portOne = isPortOneSmoke ? null : createPortOneServer(findOrder);
if (portOne) {
  await new Promise((resolve) =>
    portOne.server.listen(PORTONE_PORT, "127.0.0.1", resolve),
  );
}

const control = createControlServer(async () => {
  portOne?.reset();
  await resetDatabase();
});
await new Promise((resolve) =>
  control.listen(CONTROL_PORT, "127.0.0.1", resolve),
);

const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(APP_PORT),
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      MONGO_TEST_URI: mongoUri,
      JWT_SECRET: "e2e-jwt-secret-at-least-thirty-two-characters",
      ENTRY_JWT_SECRET: "e2e-entry-secret-at-least-thirty-two-chars",
      CLOUDINARY_CLOUD_NAME: "e2e-cloud",
      CLOUDINARY_API_KEY: "e2e-key",
      CLOUDINARY_API_SECRET: "e2e-secret",
      NEXT_PUBLIC_CLOUDINARY_E2E_MOCK: "enabled",
      NEXT_PUBLIC_PORTONE_STORE_ID: isPortOneSmoke
        ? process.env.PORTONE_STORE_ID
        : "store-e2e",
      NEXT_PUBLIC_PORTONE_CHANNEL_KEY: isPortOneSmoke
        ? process.env.PORTONE_CHANNEL_KEY
        : "channel-e2e",
      NEXT_PUBLIC_PORTONE_E2E_MOCK: isPortOneSmoke ? "" : "enabled",
      NEXT_PUBLIC_PORTONE_MANUAL_SMOKE: isPortOneSmoke ? "enabled" : "",
      PORTONE_API_SECRET: isPortOneSmoke
        ? process.env.PORTONE_API_SECRET
        : "portone-e2e-secret",
      PORTONE_API_BASE_URL: isPortOneSmoke
        ? ""
        : `http://127.0.0.1:${PORTONE_PORT}`,
    },
  },
);

let isShuttingDown = false;
async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  if (!app.killed) app.kill(signal);
  if (portOne) await new Promise((resolve) => portOne.server.close(resolve));
  await new Promise((resolve) => control.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await shutdown(signal);
    process.exit(0);
  });
}

app.on("exit", async (code) => {
  await shutdown("SIGTERM");
  process.exit(code ?? 1);
});
