import "server-only";

import { AppError } from "@/domain/error";

const getAppUrl = () => {
  const value = process.env.APP_URL;
  if (!value) {
    throw new AppError("INTERNAL", "APP_URL 환경변수가 설정되지 않았습니다.");
  }

  const url = URL.parse(value);
  if (!url || !["http:", "https:"].includes(url.protocol)) {
    throw new AppError(
      "INTERNAL",
      "APP_URL은 유효한 HTTP(S) URL이어야 합니다.",
    );
  }

  return url;
};

const getCronSecret = () => process.env.CRON_SECRET;
const getPortOneWebhookSecret = () => process.env.PORTONE_WEBHOOK_SECRET;
const getPortOneWebhookStoreId = () => process.env.PORTONE_WEBHOOK_STORE_ID;

export {
  getAppUrl,
  getCronSecret,
  getPortOneWebhookSecret,
  getPortOneWebhookStoreId,
};
