import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/server/actions/create-guestbook-action", () => ({
  createGuestbookAction: vi.fn(),
}));
vi.mock("@/server/actions/delete-guestbook-action", () => ({
  deleteGuestbookAction: vi.fn(),
}));

import {
  createAppStore,
  type AppStoreApi,
} from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { MobileInvitationMessage } from "../../_components/MobileInvitationMessage";
import InvitationLayout from "../layout";

let testStore: AppStoreApi;

// 창을 여는 버튼은 초대장 본문에, 창은 (invitation) 레이아웃에 있어 둘을 함께 렌더한다.
const renderInvitationMessage = () =>
  render(
    <StoreProvider store={testStore}>
      <InvitationLayout>
        <MobileInvitationMessage
          parties={[
            {
              title: "신랑",
              name: "김철수",
              parents: [],
              contacts: [
                { relation: "신랑", name: "김철수", phone: "010-1111-1111" },
              ],
            },
            { title: "신부", name: "이영희", parents: [], contacts: [] },
          ]}
        />
      </InvitationLayout>
    </StoreProvider>,
  );

describe("GuestbookModal", () => {
  beforeEach(() => {
    testStore = createAppStore();
  });

  it("초대장에서 연락하기를 누르면 연락처 창이 열린다", async () => {
    const user = userEvent.setup();
    renderInvitationMessage();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "신랑측 연락하기" }));

    expect(
      await screen.findByRole("dialog", { name: "연락처" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "신랑 김철수의 연락처" }),
    ).toHaveTextContent("010-1111-1111");
  });

  it("연락처 창을 닫으면 창이 사라진다", async () => {
    const user = userEvent.setup();
    renderInvitationMessage();
    await user.click(screen.getByRole("button", { name: "신랑측 연락하기" }));
    await screen.findByRole("dialog", { name: "연락처" });

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it.each([
    {
      type: "WRITE_GUESTBOOK" as const,
      payload: { publicKey: "public-key-1" },
      dialogName: "방명록 작성",
    },
    {
      type: "DELETE_GUESTBOOK" as const,
      payload: { id: "entry-1", publicKey: "public-key-1" },
      dialogName: "비밀번호 확인",
    },
  ])(
    "$type 요청이 오면 그 양식을 창에 보여준다",
    async ({ type, payload, dialogName }) => {
      renderInvitationMessage();

      act(() =>
        testStore.getState().setIsOpen({ isOpen: true, type, payload }),
      );

      expect(
        await screen.findByRole("dialog", { name: dialogName }),
      ).toBeInTheDocument();
    },
  );
});
