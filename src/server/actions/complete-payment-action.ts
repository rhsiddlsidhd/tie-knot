"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import type { ApiResponse } from "@/domain/error";
import { completePayment } from "@/server/data/payment";
import type { PayStatus } from "@/domain/payment";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";

const completePaymentAction = async (
  paymentId: string,
): Promise<ApiResponse<{ status: PayStatus }>> => {
  try {
    const status = await completePayment(paymentId);

    revalidatePath(ROUTES.myOrders.root);

    return { success: true, data: { status } };
  } catch (e) {
    return actionError(e);
  }
};

export { completePaymentAction };
