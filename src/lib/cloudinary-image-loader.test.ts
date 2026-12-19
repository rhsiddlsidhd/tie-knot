import { expect, it } from "vitest";
import { cloudinaryImageLoader } from "./cloudinary-image-loader";

it.each([
  [undefined, "q_auto"],
  [80, "q_80"],
] as const)(
  "품질이 %s일 때 너비와 변환 옵션을 업로드 경로에 추가한다",
  (quality, expected) => {
    expect(
      cloudinaryImageLoader({
        src: "https://res.cloudinary.com/demo/image/upload/a.jpg",
        width: 640,
        ...(quality !== undefined ? { quality } : {}),
      }),
    ).toBe(
      `https://res.cloudinary.com/demo/image/upload/f_auto,${expected},w_640,c_scale/a.jpg`,
    );
  },
);
