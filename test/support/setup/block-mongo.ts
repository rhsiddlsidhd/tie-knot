import type * as MongoModule from "mongodb";
import type * as MongooseModule from "mongoose";
import { vi } from "vitest";

const { rejectConnection } = vi.hoisted(() => ({
  rejectConnection: async (): Promise<never> => {
    throw new Error(
      "unit 테스트에서 MongoDB에 연결할 수 없습니다. 실제 DB 연결은 integration-db에서 실행하세요.",
    );
  },
}));

// 모델과 ObjectId는 그대로 사용하고, URI가 주입된 경우에도 연결만 차단한다.
// Mongoose가 별도 버전의 드라이버를 포함할 수 있어 두 경로를 모두 막는다.
vi.mock("mongoose", async (importOriginal) => {
  const actual = await importOriginal<typeof MongooseModule>();
  actual.default.mongo.MongoClient.prototype.connect = rejectConnection;
  return actual;
});

vi.mock("mongodb", async (importOriginal) => {
  const actual = await importOriginal<typeof MongoModule>();
  actual.MongoClient.prototype.connect = rejectConnection;
  return actual;
});
