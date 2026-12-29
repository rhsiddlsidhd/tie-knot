import type React from "react";
import { Header } from "../_components/Header";

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    // 표를 유지하려고 1024px보다 좁은 창에서는 헤더와 본문을 함께 가로로 스크롤한다.
    // overflow를 주면 헤더의 sticky 기준이 바뀌므로 문서가 스크롤하게 둔다.
    <div className="bg-background flex min-h-screen w-full min-w-[1024px] flex-col">
      <Header navigationType="ADMIN" isLoginRequired />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-[96rem] px-4 py-8">{children}</div>
      </main>
    </div>
  );
};

export default AdminLayout;
