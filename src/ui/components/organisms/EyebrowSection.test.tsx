import { render } from "@testing-library/react";
import { it, expect } from "vitest";
import { EyebrowSection } from "./EyebrowSection";

it("구역의 영문 표제와 제목 뒤에 본문을 배치한다", () => {
  const { container } = render(
    <EyebrowSection eyebrow="GALLERY" heading="사진">
      본문
    </EyebrowSection>,
  );
  expect(container).toHaveTextContent(/^GALLERY사진본문$/);
});
