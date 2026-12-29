import { expect, test } from "@test/support/playwright/fixtures";

const longMessage =
  "오랜 시간 함께한 두 분의 결혼을 축하드립니다. 서로 아끼고 배려하며 지금처럼 늘 웃는 모습으로 예쁘게 사시길 바랍니다. 결혼식 날 꼭 찾아뵙고 인사드리겠습니다. 다시 한번 진심으로 축하드려요!";

test("방명록은 긴 글을 펼쳐 볼 수 있고 아래에 글이 남아 있음을 알려준다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/preview/sample");
  const writeButton = page.getByRole("button", { name: "방명록 작성하기" });
  await writeButton.click();
  await page.getByLabel("이름").fill("테스트 하객");
  await page.locator('input[name="password"]').fill("1234");
  await page.getByLabel("메시지").fill(longMessage);
  await page.getByRole("button", { name: "축하 글 전달하기" }).click();

  const card = page.getByRole("listitem").filter({ hasText: "테스트 하객" });
  const message = card.getByText(longMessage);
  await expect(message).toBeVisible();
  await expect(message).toHaveCSS("text-align", "start");
  // 카드 너비는 글 길이가 아니라 영역 너비를 따른다. 좁은 화면의 작성 버튼은 영역 너비를 채운다.
  expect((await card.boundingBox())?.width).toBe(
    (await writeButton.boundingBox())?.width,
  );

  const isClipped = () =>
    message.evaluate((element) => element.scrollHeight > element.clientHeight);
  expect(await isClipped()).toBe(true);
  await card.getByRole("button", { name: "더 보기" }).click();
  await expect(card.getByRole("button", { name: "접기" })).toBeVisible();
  expect(await isClipped()).toBe(false);

  const fade = page.locator('[data-slot="guestbook-list-fade"]');
  await expect(fade).toBeVisible();
  // 끝에 닿으면 글을 더 불러오므로 모두 불러와 표시가 사라질 때까지 내린다.
  await expect(async () => {
    await page
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: /님의 글 삭제$/ }) })
      .last()
      .scrollIntoViewIfNeeded();
    await expect(fade).toBeHidden({ timeout: 300 });
  }).toPass();
});
