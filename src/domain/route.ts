import type { ProductCategory, SubCategory } from "./product-category";
import type { MobileInvitationTheme } from "./theme";

const ROUTES = {
  home: "/",
  login: "/login",
  loginForCheckout: (productId: string) =>
    `/login?productId=${encodeURIComponent(productId)}`,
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
    checkout: (productId: string) =>
      `/payment?productId=${encodeURIComponent(productId)}`,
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
    byCategory: (category: ProductCategory) => `/products/${category}`,
    bySubCategory: (category: ProductCategory, subCategory: SubCategory) =>
      `/products/${category}?subCategory=${subCategory}`,
    detail: (category: ProductCategory, id: string) =>
      `/products/${category}/${id}`,
  },
  invitation: {
    detail: (publicKey: string) => `/invitations/${publicKey}`,
  },
  preview: {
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
