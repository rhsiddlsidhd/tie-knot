"use client";

import { Component, useTransition, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSWRConfig } from "swr";

import { toErrorPayload } from "@/domain/error";
import { Button } from "@/ui/components/ui/button";
import { Empty, EmptyDescription } from "@/ui/components/ui/empty";

interface ListErrorBoundaryProps {
  /** 목록의 SWR key. 다시 시도할 때 이 key만 비우고, 바뀌면 오류를 지운다. */
  listKey: string;
  children: ReactNode;
}

interface ListErrorProps {
  error: unknown;
  listKey: string;
  onRecover: () => void;
}

// 목록에는 오류를 붙일 입력이 없으므로, 조건 오류의 구체적인 이유를 요약 문구보다 먼저 보여준다.
const getListErrorMessage = (error: unknown) => {
  const { message, errors } = toErrorPayload(error);
  return Object.values(errors ?? {}).flat()[0] ?? message;
};

const ListError = ({ error, listKey, onRecover }: ListErrorProps) => {
  const { mutate } = useSWRConfig();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const retry = () => {
    void mutate(listKey, undefined, { revalidate: false });
    onRecover();
  };
  // 검색어·필터·정렬·페이지를 모두 지워 조건 없는 목록으로 돌아간다.
  const resetQuery = () => {
    // 오류를 먼저 지우면 이전 조건으로 다시 조회한다. Next.js는 바뀐 URL을 microtask에서 반영하므로
    // 오류 지우기를 transition으로 미뤄 URL이 먼저 반영되게 한다.
    startTransition(() => {
      window.history.replaceState(null, "", pathname);
      onRecover();
    });
  };

  return (
    <Empty>
      <EmptyDescription>{getListErrorMessage(error)}</EmptyDescription>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={retry}>
          다시 시도
        </Button>
        {searchParams.toString() && (
          <Button type="button" variant="outline" onClick={resetQuery}>
            조건 초기화
          </Button>
        )}
      </div>
    </Empty>
  );
};

// 조회 오류를 표 자리에 인라인으로 보여주고, 다시 시도·조건 초기화하거나 key가 바뀌면 표를 다시 그린다.
class ListErrorBoundary extends Component<
  ListErrorBoundaryProps,
  { error: unknown; hasError: boolean }
> {
  override state = { error: undefined as unknown, hasError: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, hasError: true };
  }

  override componentDidUpdate(prevProps: ListErrorBoundaryProps) {
    if (this.state.hasError && prevProps.listKey !== this.props.listKey) {
      this.clearError();
    }
  }

  clearError = () => this.setState({ error: undefined, hasError: false });

  override render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <ListError
        error={this.state.error}
        listKey={this.props.listKey}
        onRecover={this.clearError}
      />
    );
  }
}

export { ListErrorBoundary };
export type { ListErrorBoundaryProps };
