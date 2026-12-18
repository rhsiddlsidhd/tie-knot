import "server-only";

const getMetadataBaseUrl = () => {
  if (!process.env.BASE_URL || !process.env.DEPLOYMENT_BASE_URL) {
    throw new Error("환경변수가 설정되지 않았습니다.");
  }
  return process.env.NODE_ENV === "development"
    ? process.env.BASE_URL
    : process.env.DEPLOYMENT_BASE_URL;
};

const getCronSecret = () => process.env.CRON_SECRET;
const getPortOneWebhookSecret = () => process.env.PORTONE_WEBHOOK_SECRET;
const getPortOneWebhookStoreId = () => process.env.PORTONE_WEBHOOK_STORE_ID;

export {
  getMetadataBaseUrl,
  getCronSecret,
  getPortOneWebhookSecret,
  getPortOneWebhookStoreId,
};
