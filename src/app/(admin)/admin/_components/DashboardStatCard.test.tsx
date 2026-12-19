import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Package } from "lucide-react";
import { DashboardStatCard } from "./DashboardStatCard";

describe("DashboardStatCard", () => {
  it("제목, 값, 설명, 증감을 보여준다", () => {
    render(
      <DashboardStatCard
        title="등록 상품"
        icon={Package}
        value="24"
        description="삭제 제외 전체 상품"
        trend={{ label: "+2개 이번 달", direction: "up" }}
      />,
    );

    expect(screen.getByText("등록 상품")).toBeInTheDocument();
    expect(screen.getByText("24")).toBeInTheDocument();
    expect(screen.getByText("삭제 제외 전체 상품")).toBeInTheDocument();
    expect(screen.getByText("+2개 이번 달")).toBeInTheDocument();
  });

  it("증감이 없으면 값과 설명만 보여준다", () => {
    render(
      <DashboardStatCard
        title="등록 상품"
        icon={Package}
        value="0"
        description="삭제 제외 전체 상품"
        trend={null}
      />,
    );

    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("삭제 제외 전체 상품")).toBeInTheDocument();
    expect(screen.queryByText(/이번 달|지난 달/)).not.toBeInTheDocument();
  });
});
