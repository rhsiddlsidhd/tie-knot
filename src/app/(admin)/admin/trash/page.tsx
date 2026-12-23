import { redirect } from "next/navigation";

import { ROUTES } from "@/domain/route";

// 휴지통은 도메인별 하위 경로로 나눈다. 지금은 상품만 휴지통을 가진다.
const TrashPage = () => redirect(ROUTES.admin.trash.products);

export default TrashPage;
