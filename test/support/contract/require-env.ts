/** 누락된 설정을 외부 API 오류로 오인하지 않도록 요청 전에 이름을 밝혀 실패한다. */
const requireEnv = (...names: string[]) => {
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`contract test 환경변수 누락: ${missing.join(", ")}`);
  }
};

export { requireEnv };
