import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { VenueNavigation } from "./VenueNavigation";
import { openApp } from "@/client/integrations/deeplink/open-app";

vi.mock("@/client/integrations/deeplink/open-app", () => ({
  openApp: { openNaverMap: vi.fn(), openTmap: vi.fn(), openKakaoMap: vi.fn() },
}));
it("지도 앱에 예식장 주소와 필요한 출발·도착 좌표를 전달한다", async () => {
  const user = userEvent.setup();
  const geoState = {
    current: { lat: 37, lng: 127 },
    target: { lat: 38, lng: 128 },
  };
  render(<VenueNavigation address="서울" geoState={geoState} />);
  for (const name of ["네이버지도", "티맵", "카카오내비"])
    await user.click(screen.getByRole("button", { name: new RegExp(name) }));
  expect(openApp.openNaverMap).toHaveBeenCalledWith({
    ...geoState,
    address: "서울",
  });
  expect(openApp.openKakaoMap).toHaveBeenCalledWith({
    ...geoState,
    address: "서울",
  });
  expect(openApp.openTmap).toHaveBeenCalledWith("서울");
});
