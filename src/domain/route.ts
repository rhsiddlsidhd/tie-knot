import type { SubCategory } from "./product-category";
import type { MobileInvitationTheme } from "./theme";

const ROUTES = {
  home: "/",
  login: "/login",
  signup: "/signup",
  findId: "/find-id",
  findPw: "/find-password",
  changePw: "/change-password",
  profile: "/my-profile",
  support: "/support",
  terms: "/terms",
  privacy: "/privacy",
  search: "/search",
  payment: {
    root: "/payment",
    result: "/payment-result",
    success: "/payment/success",
  },
  myOrders: {
    root: "/my-orders",
    detail: (orderId: string) => `/my-orders/${orderId}`,
    mobileInvitation: (orderId: string) =>
      `/my-orders/${orderId}/mobile-invitation`,
    mobileInvitationPreview: (orderId: string) =>
      `/my-orders/${orderId}/mobile-invitation/preview`,
  },
  products: {
    root: "/products",
    // subCategory를 안 넘기면 기존 동작 그대로 → 기존 호출부(navigation.ts, SearchEmptyState.tsx) 무회귀
    byCategory: (category: string, subCategory?: SubCategory) =>
      subCategory
        ? `/products/${category}?subCategory=${subCategory}`
        : `/products/${category}`,
    detail: (category: string, id: string) => `/products/${category}/${id}`,
  },
  preview: {
    detail: (publicKey: string) => `/preview/${publicKey}`,
    sample: "/preview/sample",
    sampleTheme: (theme: MobileInvitationTheme) => `/preview/sample/${theme}`,
    samplePublicKey: "sample",
  },
  admin: {
    dashboard: "/admin",
    orders: "/admin/orders",
    reviews: "/admin/reviews",
    users: "/admin/users",
    settings: "/admin/settings",
    products: {
      root: "/admin/products",
      new: "/admin/products/new",
      edit: (productId: string) => `/admin/products/${productId}/edit`,
    },
    premiumFeatures: {
      root: "/admin/premium-features",
      new: "/admin/premium-features/new",
      edit: (featureId: string) => `/admin/premium-features/${featureId}/edit`,
      products: (featureId: string) =>
        `/admin/premium-features/${featureId}/products`,
    },
    deletedProducts: "/admin/deleted-products",
  },
} as const;

export { ROUTES };
