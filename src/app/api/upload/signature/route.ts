import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { createUploadSignatureForCurrentUser } from "@/server/data/upload";
import { AppError } from "@/domain/error";

type UploadSignature = Awaited<
  ReturnType<typeof createUploadSignatureForCurrentUser>
>;

interface UploadSignatureRequestBody {
  folder?: string;
  paramsToSign?: Record<string, unknown>;
}

const POST = async (
  request: NextRequest,
): Promise<ApiRouteResponse<UploadSignature>> => {
  try {
    let parsedBody: unknown;
    try {
      parsedBody = await request.json();
    } catch {
      throw new AppError(
        "VALIDATION",
        "요청 본문이 올바른 JSON 형식이 아닙니다.",
      );
    }

    if (typeof parsedBody !== "object" || parsedBody === null) {
      throw new AppError(
        "VALIDATION",
        "요청 본문이 올바른 JSON 형식이 아닙니다.",
      );
    }

    const { folder: requestedFolder, paramsToSign } =
      parsedBody as UploadSignatureRequestBody;
    const folder =
      requestedFolder ??
      (typeof paramsToSign?.folder === "string"
        ? paramsToSign.folder
        : undefined);

    return routeSuccess(
      await createUploadSignatureForCurrentUser(folder, paramsToSign),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { POST };
