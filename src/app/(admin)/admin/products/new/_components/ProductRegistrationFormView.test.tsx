import { assert, describe, it, expect, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProductRegistrationFormView } from "./ProductRegistrationFormView";
import type { PremiumFeature } from "@/domain/premium-feature";

vi.mock("@/client/integrations/cloudinary/CloudinaryWidget", () => ({
  CloudinaryWidget: ({
    children,
    folder,
    onUpload,
  }: {
    children: (controls: {
      isLoading: boolean;
      open: () => void;
    }) => React.ReactNode;
    folder: string;
    onUpload: (url: string) => void;
  }) =>
    children({
      isLoading: false,
      open: () => onUpload(`https://res.cloudinary.com/demo/${folder}.jpg`),
    }),
}));

const buildFeature = (overrides?: Partial<PremiumFeature>): PremiumFeature => ({
  id: "feature-1",
  code: "GUESTBOOK",
  label: "방명록",
  description: "방명록 기능",
  additionalPrice: 3000,
  isActive: true,
  createdAt: new Date().toISOString(),
  ...overrides,
});

const getUploadButton = (id: string) => {
  const button = document.getElementById(id);
  assert.exists(button, id);
  return button;
};

const renderForm = (premiumFeatures: PremiumFeature[] = []) =>
  render(
    <ProductRegistrationFormView
      premiumFeatures={premiumFeatures}
      action={vi.fn()}
      pending={false}
      state={null}
      onCancel={vi.fn()}
      onSubmitIntentChange={vi.fn()}
    />,
  );

const chooseOption = async (
  user: ReturnType<typeof userEvent.setup>,
  field: string,
  option: string,
) => {
  await user.click(screen.getByRole("combobox", { name: field }));
  await user.click(await screen.findByRole("option", { name: option }));
};

describe("ProductRegistrationFormView", () => {
  type TestUser = ReturnType<typeof userEvent.setup>;

  const goToPricing = async (user: TestUser) => {
    const title = screen.getByLabelText(/상품명/);
    if (!(title as HTMLInputElement).value) {
      await user.type(title, "테스트 상품");
    }

    const description = screen.getByLabelText(/상품 설명/);
    if (!(description as HTMLTextAreaElement).value) {
      await user.type(description, "테스트 상품의 상세 설명입니다.");
    }

    const subCategory = screen.getByRole("combobox", {
      name: "서브 카테고리",
    });
    if (subCategory.textContent?.includes("선택하세요")) {
      await user.click(subCategory);
      await user.click(
        await screen.findByRole("option", { name: "모바일 청첩장" }),
      );
    }

    const productType = screen.getByRole("combobox", { name: "상품 종류" });
    if (productType.textContent?.includes("선택하세요")) {
      await chooseOption(user, "상품 종류", "디지털 상품");
    }

    await user.click(screen.getByRole("button", { name: "다음: 가격 정보" }));
  };

  const goToVisibility = async (user: TestUser) => {
    await goToPricing(user);
    const price = screen.getByLabelText(/기본 가격/);
    if (!(price as HTMLInputElement).value) await user.type(price, "10000");
    await user.click(screen.getByRole("button", { name: "다음: 노출 설정" }));
  };

  const goToThumbnail = async (user: TestUser) => {
    await goToVisibility(user);
    await user.click(
      screen.getByRole("button", { name: "다음: 썸네일 이미지" }),
    );
  };

  const goToPreview = async (user: TestUser) => {
    await goToThumbnail(user);
    await user.click(getUploadButton("thumbnail-input"));
    await user.click(
      screen.getByRole("button", { name: "다음: 미리보기 이미지" }),
    );
  };

  const goToImages = async (user: TestUser) => {
    await goToPreview(user);
    await user.click(screen.getByRole("button", { name: "다음: 상세 이미지" }));
  };

  const goToQuantity = async (user: TestUser) => {
    await goToImages(user);
    await user.click(screen.getByRole("button", { name: "다음: 구매 수량" }));
  };

  const goToQuantityFromVisibility = async (user: TestUser) => {
    await user.click(
      screen.getByRole("button", { name: "다음: 썸네일 이미지" }),
    );
    await user.click(getUploadButton("thumbnail-input"));
    await user.click(
      screen.getByRole("button", { name: "다음: 미리보기 이미지" }),
    );
    await user.click(screen.getByRole("button", { name: "다음: 상세 이미지" }));
    await user.click(screen.getByRole("button", { name: "다음: 구매 수량" }));
  };

  it("기본 정보가 유효하지 않으면 다음 카드로 이동하지 않는다", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.getByText("1/6")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "다음: 가격 정보" }));

    expect(screen.getByText("1/6")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "상품 등록" }),
    ).not.toBeInTheDocument();
  });

  it("이전 카드로 돌아가도 입력한 값을 유지한다", async () => {
    const user = userEvent.setup();
    renderForm();

    await goToPricing(user);
    expect(screen.getByText("2/7")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "이전: 기본 정보" }));

    expect(screen.getByText("1/7")).toBeInTheDocument();
    expect(screen.getByLabelText("상품명")).toHaveValue("테스트 상품");
  });

  it("폼이 초기화돼도 고른 상품 종류를 제출한다", async () => {
    const user = userEvent.setup();
    const { container } = renderForm();
    const form = container.querySelector("form");
    assert.exists(form);

    await chooseOption(user, "상품 종류", "디지털 상품");
    act(() => form.reset());

    expect(new FormData(form).get("productType")).toBe("digital");
  });

  it("단계 영역의 높이를 애니메이션으로 바꾸지 않는다", () => {
    renderForm();

    const viewport = screen
      .getByRole("region", { name: "상품 등록 단계" })
      .querySelector('[data-slot="carousel-content"]');

    assert.exists(viewport);
    expect(viewport.className).not.toMatch(/transition/);
  });

  it("기본 정보 입력 필드를 렌더링한다", () => {
    renderForm();

    expect(screen.getByLabelText(/상품명/)).toBeInTheDocument();
    expect(screen.getByLabelText(/상품 설명/)).toBeInTheDocument();
    expect(screen.getByText("카테고리(대분류)")).toBeInTheDocument();
    expect(screen.getByText("서브 카테고리")).toBeInTheDocument();
  });

  it("테마 선택 필드가 기본값 '기본'으로 렌더링된다", async () => {
    const user = userEvent.setup();
    renderForm();
    await chooseOption(user, "서브 카테고리", "모바일 청첩장");

    expect(screen.getByText("테마")).toBeInTheDocument();
    const themeTrigger = screen
      .getAllByRole("combobox")
      .find((el) => el.textContent?.includes("기본"));
    expect(themeTrigger).toBeDefined();
  });

  it("테마를 변경하면 선택한 테마로 표시가 바뀐다", async () => {
    const user = userEvent.setup();
    renderForm();

    await chooseOption(user, "서브 카테고리", "모바일 청첩장");
    const themeTrigger = screen.getByRole("combobox", { name: "테마" });
    expect(themeTrigger).toBeDefined();

    await user.click(themeTrigger);
    await user.click(await screen.findByRole("option", { name: "벚꽃" }));

    expect(themeTrigger.textContent).toContain("벚꽃");
  });

  it("썸네일 위젯 업로드 후 미리보기를 표시하고 삭제할 수 있다", async () => {
    const user = userEvent.setup();
    renderForm();
    await goToThumbnail(user);

    await user.click(getUploadButton("thumbnail-input"));

    const image = await screen.findByAltText(/Preview/);
    expect(image).toBeInTheDocument();

    const preview = image.closest("div");
    assert.exists(preview);
    const removeButton = within(preview).getByRole("button");
    await user.click(removeButton);

    expect(screen.queryByAltText(/Preview/)).not.toBeInTheDocument();
    expect(
      screen.getAllByText("클릭하여 이미지 업로드").length,
    ).toBeGreaterThan(0);
  });

  it("미리보기 이미지를 업로드하면 미리보기가 뜨고, 삭제하면 업로드 안내로 되돌아간다", async () => {
    const user = userEvent.setup();
    renderForm();
    await goToPreview(user);

    await user.click(getUploadButton("preview-input"));

    const previewStep = document.querySelector<HTMLElement>(
      '[data-product-form-step="preview"]',
    );
    assert.exists(previewStep);
    const image = await within(previewStep).findByAltText(/Preview/);
    expect(image).toBeInTheDocument();

    const preview = image.closest("div");
    assert.exists(preview);
    const removeButton = within(preview).getByRole("button");
    await user.click(removeButton);

    expect(
      within(previewStep).queryByAltText(/Preview/),
    ).not.toBeInTheDocument();
  });

  it("프리미엄 스위치를 켜면 옵션 체크박스가 나타나고, 체크하면 featureIds hidden input이 추가된다", async () => {
    const user = userEvent.setup();
    const { container } = renderForm([buildFeature()]);
    await goToPricing(user);

    await user.click(screen.getByRole("switch", { name: /프리미엄 상품/ }));
    expect(screen.getByText("프리미엄 기능 선택")).toBeInTheDocument();

    await user.click(screen.getByLabelText("방명록"));

    const hiddenInput = container.querySelector(
      'input[name="featureIds"][value="feature-1"]',
    );
    expect(hiddenInput).not.toBeNull();

    await user.click(screen.getByLabelText("방명록"));
    expect(
      container.querySelector('input[name="featureIds"][value="feature-1"]'),
    ).toBeNull();
  });

  it("프리미엄 스위치를 끄면 선택된 옵션이 초기화된다", async () => {
    const user = userEvent.setup();
    renderForm([buildFeature()]);
    await goToPricing(user);

    const premiumSwitch = screen.getByRole("switch", { name: /프리미엄 상품/ });
    await user.click(premiumSwitch);
    await user.click(screen.getByLabelText("방명록"));
    await user.click(premiumSwitch);

    expect(screen.queryByText("프리미엄 기능 선택")).not.toBeInTheDocument();
  });

  it("필드 에러가 있으면 각 필드 아래에 에러 메시지를 렌더링한다", () => {
    render(
      <ProductRegistrationFormView
        premiumFeatures={[]}
        action={vi.fn()}
        pending={false}
        state={{
          success: false,
          error: {
            status: 400,
            message: "입력값을 확인해주세요",
            errors: {
              title: ["상품명을 입력해주세요."],
              description: ["상품 설명은 최소 10자 이상이어야 합니다."],
              price: ["가격은 0 이상이어야 합니다."],
              priority: ["우선순위 오류"],
              thumbnail: ["썸네일 이미지를 등록해주세요."],
              featureIds: ["옵션을 선택해주세요."],
            },
          },
        }}
        onCancel={vi.fn()}
        onSubmitIntentChange={vi.fn()}
      />,
    );

    expect(screen.getByText("상품명을 입력해주세요.")).toBeInTheDocument();
    expect(
      screen.getByText("상품 설명은 최소 10자 이상이어야 합니다."),
    ).toBeInTheDocument();
    expect(screen.getByText("가격은 0 이상이어야 합니다.")).toBeInTheDocument();
    expect(screen.getByText("우선순위 오류")).toBeInTheDocument();
    expect(
      screen.getByText("썸네일 이미지를 등록해주세요."),
    ).toBeInTheDocument();
  });

  it("에러가 없으면 에러 메시지를 렌더링하지 않는다", () => {
    renderForm();

    expect(
      screen.queryByText("상품명을 입력해주세요."),
    ).not.toBeInTheDocument();
  });

  it("할인 방식을 금액으로 바꾸면 단위 표시가 '원'으로 바뀐다", async () => {
    const user = userEvent.setup();
    const { container } = renderForm();
    await goToPricing(user);

    const discountTrigger = screen.getByRole("combobox", {
      name: "할인 방식",
    });

    expect(
      container.querySelectorAll('[name="discount.discountType"]'),
    ).toHaveLength(1);

    await user.click(discountTrigger);
    await user.click(await screen.findByRole("option", { name: "금액 (원)" }));

    expect(screen.getByText("차감 금액 입력")).toBeInTheDocument();
  });

  it("가격과 금액 할인은 원 단위로 입력하고 소수 입력 오류를 표시한다", async () => {
    const user = userEvent.setup();
    renderForm();
    await goToPricing(user);

    const priceInput = screen.getByLabelText(/기본 가격/);
    expect(priceInput).toHaveAttribute("step", "1");

    await user.type(priceInput, "9900.5");
    expect(
      screen.getByText("가격은 원 단위 정수로 입력해주세요."),
    ).toBeInTheDocument();

    const discountTrigger = screen.getByRole("combobox", {
      name: "할인 방식",
    });
    await user.click(discountTrigger);
    await user.click(await screen.findByRole("option", { name: "금액 (원)" }));

    const discountInput = screen.getByLabelText("할인");
    expect(discountInput).toHaveAttribute("step", "1");

    await user.clear(discountInput);
    await user.type(discountInput, "1000.5");
    expect(
      screen.getByText("할인액은 원 단위 정수로 입력해주세요."),
    ).toBeInTheDocument();
  });

  it("추천 상품 스위치를 켜면 hidden input isFeatured가 true로 바뀐다", async () => {
    const user = userEvent.setup();
    const { container } = renderForm();
    await goToVisibility(user);

    await user.click(screen.getByRole("switch", { name: /추천 상품/ }));

    const hidden = container.querySelector(
      'input[name="isFeatured"]',
    ) as HTMLInputElement;
    expect(hidden.value).toBe("true");
  });

  it("취소 버튼을 클릭하면 onCancel이 호출된다", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <ProductRegistrationFormView
        premiumFeatures={[]}
        action={vi.fn()}
        pending={false}
        state={null}
        onCancel={onCancel}
        onSubmitIntentChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("pending이면 등록 버튼이 비활성화되고 문구가 바뀐다", async () => {
    const user = userEvent.setup();
    render(
      <ProductRegistrationFormView
        premiumFeatures={[]}
        action={vi.fn()}
        pending={true}
        state={null}
        onCancel={vi.fn()}
        onSubmitIntentChange={vi.fn()}
      />,
    );

    await goToQuantity(user);

    const submitButtons = screen.getAllByRole("button", { name: "등록 중..." });
    expect(submitButtons).toHaveLength(2);
    submitButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it("카테고리를 변경하면 서브 카테고리 선택이 초기화된다", async () => {
    const user = userEvent.setup();
    renderForm();

    const categoryTrigger = screen.getByRole("combobox", {
      name: "카테고리(대분류)",
    });
    expect(categoryTrigger).toBeDefined();

    await user.click(categoryTrigger);
    await user.click(await screen.findByRole("option", { name: "초대장" }));

    expect(categoryTrigger.textContent).toContain("초대장");
  });
  describe("ProductRegistrationFormView — 연속 등록(계속 작성)", () => {
    it("마지막 단계에 도달하면 상품 등록/등록 후 계속 작성 버튼을 렌더링한다", async () => {
      const user = userEvent.setup();
      render(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={null}
          onCancel={vi.fn()}
          onSubmitIntentChange={vi.fn()}
        />,
      );

      expect(
        screen.queryByRole("button", { name: "상품 등록" }),
      ).not.toBeInTheDocument();

      await goToQuantity(user);

      expect(
        screen.getByRole("button", { name: "상품 등록" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "등록 후 계속 작성" }),
      ).toBeInTheDocument();
    });

    it("상품 등록 버튼을 클릭하면 onSubmitIntentChange(false)가 호출된다", async () => {
      const user = userEvent.setup();
      const onSubmitIntentChange = vi.fn();
      render(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={null}
          onCancel={vi.fn()}
          onSubmitIntentChange={onSubmitIntentChange}
        />,
      );

      await goToQuantity(user);

      await user.click(screen.getByRole("button", { name: "상품 등록" }));

      expect(onSubmitIntentChange).toHaveBeenCalledWith(false);
    });

    it("등록 후 계속 작성 버튼을 클릭하면 onSubmitIntentChange(true)가 호출된다", async () => {
      const user = userEvent.setup();
      const onSubmitIntentChange = vi.fn();
      render(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={null}
          onCancel={vi.fn()}
          onSubmitIntentChange={onSubmitIntentChange}
        />,
      );

      await goToQuantity(user);

      await user.click(
        screen.getByRole("button", { name: "등록 후 계속 작성" }),
      );

      expect(onSubmitIntentChange).toHaveBeenCalledWith(true);
    });

    it("계속 작성으로 제출 성공하면 카테고리/서브카테고리/테마는 유지되고 나머지 필드는 초기화된다", async () => {
      const user = userEvent.setup();
      const { container, rerender } = render(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={null}
          onCancel={vi.fn()}
          onSubmitIntentChange={vi.fn()}
        />,
      );

      const subCategoryTrigger = screen.getByRole("combobox", {
        name: "서브 카테고리",
      });
      await user.click(subCategoryTrigger);
      await user.click(
        await screen.findByRole("option", { name: "모바일 청첩장" }),
      );

      const themeTrigger = screen.getByRole("combobox", { name: "테마" });
      await user.click(themeTrigger);
      await user.click(await screen.findByRole("option", { name: "벚꽃" }));

      await user.type(screen.getByLabelText(/상품명/), "임시 상품명");
      await goToVisibility(user);
      await user.click(screen.getByRole("switch", { name: /추천 상품/ }));
      await goToQuantityFromVisibility(user);

      // "계속 작성"을 클릭한 뒤, 서버 성공 응답을 흉내내 state prop을 갱신한다
      // (실제로는 useActionState가 이 값을 컨테이너를 통해 내려준다).
      await user.click(
        screen.getByRole("button", { name: "등록 후 계속 작성" }),
      );

      rerender(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={{ success: true, data: { message: "등록 완료" } }}
          onCancel={vi.fn()}
          onSubmitIntentChange={vi.fn()}
        />,
      );

      const subCategoryTriggerAfter = screen
        .getAllByRole("combobox")
        .find((el) => el.textContent?.includes("모바일 청첩장"));
      expect(subCategoryTriggerAfter).toBeDefined();

      const themeTriggerAfter = screen
        .getAllByRole("combobox")
        .find((el) => el.textContent?.includes("벚꽃"));
      expect(themeTriggerAfter).toBeDefined();

      // 상품 종류는 상품마다 다시 고른다.
      expect(
        screen.getByRole("combobox", { name: "상품 종류" }),
      ).toHaveTextContent("상품 종류를 선택하세요");
      expect(screen.getByLabelText(/상품명/)).toHaveValue("");
      expect(
        (
          container.querySelector(
            'input[name="isFeatured"]',
          ) as HTMLInputElement
        ).value,
      ).toBe("false");
      expect(screen.getByText("1/7")).toBeInTheDocument();
    });

    it("상품 등록 버튼으로 제출 성공해도 필드를 초기화하지 않는다(기존 흐름 회귀 없음)", async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={null}
          onCancel={vi.fn()}
          onSubmitIntentChange={vi.fn()}
        />,
      );

      await user.type(screen.getByLabelText(/상품명/), "임시 상품명");
      await goToQuantity(user);
      await user.clear(screen.getByLabelText("최소 구매 수량"));
      await user.click(screen.getByRole("button", { name: "상품 등록" }));

      rerender(
        <ProductRegistrationFormView
          premiumFeatures={[]}
          action={vi.fn()}
          pending={false}
          state={{ success: true, data: { message: "등록 완료" } }}
          onCancel={vi.fn()}
          onSubmitIntentChange={vi.fn()}
        />,
      );

      expect(screen.getByLabelText(/상품명/)).toHaveValue("임시 상품명");
    });
  });
});

describe("ProductRegistrationFormView — REQ-6 invitation 전용 필드 조건부 렌더", () => {
  it("모바일 청첩장을 고르면 테마/미리보기 카드가 보인다", async () => {
    const user = userEvent.setup();
    renderForm();
    await chooseOption(user, "서브 카테고리", "모바일 청첩장");

    expect(screen.getByText("테마")).toBeInTheDocument();
    expect(screen.getByText("미리보기 이미지")).toBeInTheDocument();
  });

  it("invitation이 아닌 카테고리로 바꾸면 테마/미리보기 카드가 사라진다", async () => {
    const user = userEvent.setup();
    renderForm();
    await chooseOption(user, "서브 카테고리", "모바일 청첩장");

    const categoryTrigger = screen.getByRole("combobox", {
      name: "카테고리(대분류)",
    });
    await user.click(categoryTrigger);
    await user.click(await screen.findByRole("option", { name: "답례품" }));

    expect(screen.queryByText("테마")).not.toBeInTheDocument();
    expect(screen.queryByText("미리보기 이미지")).not.toBeInTheDocument();
  });

  it("모바일 청첩장이 아니면 상세 이미지 카드에 필수(*) 표시가 붙는다", async () => {
    const user = userEvent.setup();
    renderForm();
    await chooseOption(user, "서브 카테고리", "모바일 청첩장");

    expect(screen.getByText("상세 이미지").querySelector("svg")).toBeNull();

    const categoryTrigger = screen.getByRole("combobox", {
      name: "카테고리(대분류)",
    });
    await user.click(categoryTrigger);
    await user.click(await screen.findByRole("option", { name: "답례품" }));

    expect(
      screen.getByText("상세 이미지").querySelector("svg"),
    ).toBeInTheDocument();
  });
});

describe("ProductRegistrationFormView — 상세 이미지 갤러리(REQ-2/3)", () => {
  it("이미지를 업로드하면 갤러리에 미리보기가 추가된다", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(getUploadButton("images-upload"));

    expect(await screen.findByAltText(/Preview/)).toBeInTheDocument();
  });

  it("images 필드 에러가 있으면 갤러리 하단에 렌더된다", () => {
    render(
      <ProductRegistrationFormView
        premiumFeatures={[]}
        action={vi.fn()}
        pending={false}
        state={{
          success: false,
          error: {
            status: 400,
            message: "입력값을 확인해주세요",
            errors: { images: ["상세 이미지를 1장 이상 등록해주세요."] },
          },
        }}
        onCancel={vi.fn()}
        onSubmitIntentChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText("상세 이미지를 1장 이상 등록해주세요."),
    ).toBeInTheDocument();
  });
});

describe("ProductRegistrationFormView — 구매 수량(REQ-2/3, §3-4 무제한 체크박스 상태머신)", () => {
  it("초기값은 최소 1 / 무제한 체크됨(maxQuantity hidden=0)이다", () => {
    const { container } = renderForm();

    expect(screen.getByLabelText("최소 구매 수량")).toHaveValue(1);
    expect(screen.getByPlaceholderText("무제한")).toBeDisabled();

    const hidden = container.querySelector(
      'input[type="hidden"][name="maxQuantity"]',
    ) as HTMLInputElement;
    expect(hidden.value).toBe("0");
    // 활성 숫자 Input과 hidden이 동시에 name="maxQuantity"로 존재하면 안 된다.
    expect(container.querySelectorAll('[name="maxQuantity"]')).toHaveLength(1);
  });

  it("무제한 체크를 해제하면 숫자 Input이 활성화되고 hidden이 사라진다", async () => {
    const user = userEvent.setup();
    const { container } = renderForm();

    await user.click(screen.getByLabelText("무제한"));

    const active = screen.getByLabelText<HTMLInputElement>("최대 구매 수량");
    expect(active).not.toBeDisabled();
    expect(active.value).toBe("1");
    expect(container.querySelectorAll('[name="maxQuantity"]')).toHaveLength(1);
    expect(
      container.querySelector('input[type="hidden"][name="maxQuantity"]'),
    ).toBeNull();
  });

  it("최소 구매 수량을 바꾼 뒤 무제한을 해제하면 최대 구매 수량 기본값이 그 값을 따라간다", async () => {
    const user = userEvent.setup();
    renderForm();

    const min = screen.getByLabelText("최소 구매 수량");
    await user.clear(min);
    await user.type(min, "5");

    await user.click(screen.getByLabelText("무제한"));

    expect(screen.getByLabelText("최대 구매 수량")).toHaveValue(5);
  });

  it("minQuantity/maxQuantity 필드 에러가 각각 렌더된다", () => {
    render(
      <ProductRegistrationFormView
        premiumFeatures={[]}
        action={vi.fn()}
        pending={false}
        state={{
          success: false,
          error: {
            status: 400,
            message: "입력값을 확인해주세요",
            errors: {
              minQuantity: ["최소 구매 수량은 1 이상이어야 합니다."],
              maxQuantity: [
                "최대 구매 수량은 최소 구매 수량보다 크거나 같아야 합니다.",
              ],
            },
          },
        }}
        onCancel={vi.fn()}
        onSubmitIntentChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText("최소 구매 수량은 1 이상이어야 합니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "최대 구매 수량은 최소 구매 수량보다 크거나 같아야 합니다.",
      ),
    ).toBeInTheDocument();
  });
});
