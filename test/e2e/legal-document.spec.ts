import type { Page } from "@playwright/test";

import { expect, test } from "@test/support/playwright/fixtures";

// 환경 변수 누락 같은 관계없는 콘솔 오류에 흔들리지 않도록 hydration 오류만 모은다.
function collectHydrationErrors(page: Page) {
  const errors: string[] = [];
  const collect = (message: string) => {
    if (/hydrat/i.test(message)) errors.push(message.split("\n", 1).join(""));
  };
  page.on("pageerror", (error) => collect(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") collect(message.text());
  });
  return errors;
}

async function openAndCloseDocument(page: Page, buttonName: string) {
  const dialog = page.getByRole("dialog", { name: "이용약관" });

  // 서버가 그린 버튼은 hydration을 마치기 전에는 눌러도 반응하지 않는다.
  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await page
        .getByRole("button", { name: buttonName, exact: true })
        .click({ timeout: 1_000 });
    }
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
}

test("법률 문서 모달: 고객센터 푸터에서 열고 닫아도 hydration 오류가 없다", async ({
  page,
}) => {
  const hydrationErrors = collectHydrationErrors(page);
  await page.goto("/support");

  // hydration에 실패하면 버튼이 사라질 수 있으므로 열기에 실패해도 수집한 오류를 함께 보고한다.
  try {
    await openAndCloseDocument(page, "이용약관");
  } finally {
    expect.soft(hydrationErrors).toEqual([]);
  }
});

test("법률 문서 모달: 회원가입에서 열고 닫아도 입력한 이메일이 남고 hydration 오류가 없다", async ({
  page,
}) => {
  const hydrationErrors = collectHydrationErrors(page);
  await page.goto("/signup");
  // hydration 전에 입력한 값은 사라질 수 있으므로 모달이 한 번 열린 뒤에 입력한다.
  await openAndCloseDocument(page, "이용약관 보기");
  const email = page.getByLabel("이메일", { exact: true });
  await email.fill("a@b.com");

  await openAndCloseDocument(page, "이용약관 보기");

  await expect(email).toHaveValue("a@b.com");
  expect(hydrationErrors).toEqual([]);
});

test("법률 문서 모달: 고객센터 푸터의 처리방침 버튼은 이용약관 버튼보다 굵고 색이 다르다", async ({
  page,
}) => {
  await page.goto("/support");
  const readStyle = (name: string) =>
    page
      .getByRole("contentinfo")
      .getByRole("button", { name, exact: true })
      .evaluate((button) => {
        const { color, fontWeight } = getComputedStyle(button);
        return { color, fontWeight: Number(fontWeight) };
      });

  const terms = await readStyle("이용약관");
  const privacy = await readStyle("개인정보 처리방침");

  expect.soft(privacy.fontWeight).toBeGreaterThan(terms.fontWeight);
  expect.soft(privacy.color).not.toBe(terms.color);
});
