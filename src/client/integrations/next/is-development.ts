import "client-only";

const isDevelopment = () => process.env.NODE_ENV === "development";

export { isDevelopment };
