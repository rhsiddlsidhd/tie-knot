import "server-only";
import { afterAll, expect, it, vi } from "vitest";
import { sendEmail } from "./send-email";

const sendMail = vi.hoisted(() => {
  vi.stubEnv("GMAIL_APP_PASSWORD", "test-app-password");
  return vi.fn();
});

afterAll(() => vi.unstubAllEnvs());
vi.mock("nodemailer", () => ({
  createTransport: () => ({ sendMail }),
}));

it("비밀번호 재설정 요청자에게 전달받은 링크를 담은 메일을 한 번 보낸다", async () => {
  const email = "user@example.com";
  const path = "https://example.com/reset?t=token";

  await sendEmail({ email, path });

  expect(sendMail).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      to: email,
      html: expect.stringContaining(`href="${path}"`),
    }),
  );
});
