const APP_PORT = 3100;
const PORTONE_PORT = 3198;
const CONTROL_PORT = 3197;

const admin = { email: "admin-e2e@example.com", password: "Admin-e2e1!" };
const buyer = { email: "user-e2e@example.com", password: "User-e2e1!" };
const checkoutProductId = "64b000000000000000000001";
// 비밀번호 재설정 링크를 메일 없이 만들 수 있도록 서버와 시드, 테스트가 함께 쓴다.
const entryJwtSecret = "e2e-entry-secret-at-least-thirty-two-chars";
const buyerPasswordResetTokenId = "e2e-password-reset-token";

export {
  APP_PORT,
  PORTONE_PORT,
  CONTROL_PORT,
  admin,
  buyer,
  checkoutProductId,
  entryJwtSecret,
  buyerPasswordResetTokenId,
};
