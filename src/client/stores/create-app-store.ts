import "client-only";

import { createStore } from "zustand/vanilla";
import { persist, createJSONStorage } from "zustand/middleware";
import { createOrderSlice, type OrderSlice } from "./slices/create-order-slice";
import {
  createGuestbookModalSlice,
  type GuestbookModalSlice,
} from "./slices/create-guestbook-modal-slice";

type AppStore = OrderSlice & GuestbookModalSlice;

const createAppStore = () =>
  createStore<AppStore>()(
    persist(
      (...a) => ({
        ...createOrderSlice(...a),
        ...createGuestbookModalSlice(...a),
      }),
      {
        name: "order-storage",
        storage: createJSONStorage(() => sessionStorage),
        version: 6,
        // v2: CheckoutItem에 필수 productType 필드가 추가됨 — 그 이전(version < 2)에
        // persist된 order는 productType이 없어 그대로 두면 배송 필요 여부 판단과
        // FormData 직렬화가 깨진다. 버려서 사용자가 상품 페이지에서 다시 담게 한다.
        // v3: CreateOrderResult에 필수 productType 필드가 추가됨 — 그 이전의
        // resumePayment는 결제사에 잘못된 상품 종류를 보내므로 함께 버린다. order만
        // 남기면 재결제가 새 주문 생성으로 바뀌므로 둘 다 버린다.
        // v4: 카테고리 값이 바뀜(mobile-invitation → invitation). 그 이전의 order는 옛
        // 카테고리를 보내 주문 생성 검증에 실패하므로 함께 버린다.
        // v5: order에는 상품 ID, 수량, 옵션 ID만 저장하고 가격과 상품 정보는 서버에서
        // 조회한다. resumePayment에는 주문 요약에 보여 줄 값이 추가됐다. 그 이전의 값은
        // 모양이 달라 함께 버린다.
        // v6: 옵션을 팔지 않으면서 order에서 옵션 ID가 빠졌다. 옵션을 고른 이전 선택은 화면에서
        // 본 금액과 달라지므로 함께 버린다.
        migrate: (
          persistedState,
        ): Pick<AppStore, "order" | "resumePayment"> => {
          const state = persistedState as Pick<
            AppStore,
            "order" | "resumePayment"
          >;
          return { ...state, order: null, resumePayment: null };
        },
        partialize: (state): Pick<AppStore, "order" | "resumePayment"> => ({
          order: state.order,
          resumePayment: state.resumePayment,
        }),
        onRehydrateStorage: () => (state) => {
          state?.setHasHydrated(true);
        },
      },
    ),
  );

type AppStoreApi = ReturnType<typeof createAppStore>;

export { createAppStore, type AppStore, type AppStoreApi };
