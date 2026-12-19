import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { ProfilePhotoButton } from "./ProfilePhotoButton";

it("사진 변경을 누르면 준비 중 안내를 표시한다", async () => {
  const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
  const user = userEvent.setup();
  render(<ProfilePhotoButton />);
  await user.click(screen.getByRole("button", { name: "사진 변경" }));
  expect(alert).toHaveBeenCalledWith("프로필 사진 변경 기능은 준비 중입니다");
  alert.mockRestore();
});
