"use client";

import { Component, Suspense, type ReactNode } from "react";
import { useSWRConfig } from "swr";

import { useOffsetListKey } from "@/client/hooks/useOffsetListKey";
import { useOffsetTableList } from "@/client/hooks/useOffsetTableList";
import type {
  AdminModalPropsMap,
  AdminModalType,
} from "@/client/stores/slices/create-admin-modal-slice";
import { useAdminModalStore } from "@/client/stores/useAdminModalStore";
import type { PremiumFeature } from "@/domain/premium-feature";
import { getSortKeys, type OffsetListParamSpec } from "@/lib/offset-list-query";
import { DataTableSkeleton } from "@/ui/components/atoms/DataTableSkeleton";
import { Button } from "@/ui/components/ui/button";
import { Empty, EmptyDescription } from "@/ui/components/ui/empty";
import type {
  DataTableActionCommand,
  DataTableActionsConfig,
  DataTableCommand,
  DataTableLinkCommand,
} from "@/ui/components/molecules/DataTableActions";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";
import {
  DataTable,
  type DataTableList,
  type DataTableProps,
} from "@/ui/components/organisms/DataTable";

// 모달 종류별로 행 데이터와 목록 재조회 콜백에서 모달 props를 만든다.
// 목록에서 여는 모달을 추가하려면 여기에 한 항목을 더한다.
const MODAL_PROPS_BUILDERS = {
  "EDIT-PREMIUMFEATURE": (
    premiumFeature: PremiumFeature,
    onRefreshed: () => void,
  ) => ({ premiumFeature, onRefreshed }),
} satisfies {
  [M in AdminModalType]?: (
    row: never,
    onRefreshed: () => void,
  ) => AdminModalPropsMap[M];
};

type AdminRowModalType = keyof typeof MODAL_PROPS_BUILDERS;
type AdminRowModalRow<M extends AdminRowModalType> = Parameters<
  (typeof MODAL_PROPS_BUILDERS)[M]
>[0];

/** 행 데이터가 모달 입력 타입을 만족하는 모달만 지정할 수 있다. */
type AdminDataTableModalCommand<T> = {
  [M in AdminRowModalType]: T extends AdminRowModalRow<M>
    ? { kind: "modal"; key: string; label: string; modal: M }
    : never;
}[AdminRowModalType];

type AdminDataTableCommand<T> =
  | DataTableActionCommand<T>
  | DataTableLinkCommand
  | AdminDataTableModalCommand<T>;

interface AdminDataTableActionsConfig<T> {
  label?: string;
  commands: readonly AdminDataTableCommand<T>[];
}

type AdminDataTableProps<T, S extends string> = Omit<
  DataTableProps<T, S>,
  "list" | "filterGroup" | "actions"
> & {
  endpoint: string;
  /** 선택지에 "전체"를 넣지 않는다 — 필터 UI가 붙이고 고르면 URL에서 지운다. */
  filters?: readonly DataTableFilter[];
  actions?: AdminDataTableActionsConfig<T>;
};

type OpenRowModal<T> = (
  command: AdminDataTableModalCommand<T>,
  item: T,
) => void;

// modal 명령을 표시용 표가 아는 open 명령으로 바꾼다. 여는 함수가 없으면 modal 명령은 뺀다.
const toDataTableActions = <T,>(
  { label, commands }: AdminDataTableActionsConfig<T>,
  openRowModal?: OpenRowModal<T>,
): DataTableActionsConfig<T> => ({
  ...(label === undefined ? {} : { label }),
  commands: commands.flatMap((command): DataTableCommand<T>[] => {
    if (command.kind !== "modal") return [command];
    if (!openRowModal) return [];
    return [
      {
        kind: "open",
        key: command.key,
        label: command.label,
        onOpen: (item: T) => openRowModal(command, item),
      },
    ];
  }),
});

// 필터 선택지를 URL 허용값 사양으로 바꾼다.
const toParamSpec = (
  filters: readonly DataTableFilter[] = [],
): OffsetListParamSpec =>
  Object.fromEntries(
    filters.map(({ param, options }) => [
      param,
      options.map(({ value }) => value),
    ]),
  );

interface ListErrorBoundaryProps {
  resetKey: string;
  onRetry: () => void;
  children: ReactNode;
}

const LIST_ERROR_MESSAGE = "목록을 불러오지 못했습니다.";

const getErrorMessage = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "message" in error &&
  typeof error.message === "string"
    ? error.message
    : LIST_ERROR_MESSAGE;

// 조회 오류를 표 자리에 인라인으로 보여주고, 다시 시도하거나 URL이 바뀌면 표를 다시 그린다.
class ListErrorBoundary extends Component<
  ListErrorBoundaryProps,
  { error: unknown; hasError: boolean }
> {
  override state = { error: undefined as unknown, hasError: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, hasError: true };
  }

  override componentDidUpdate(prevProps: ListErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: undefined, hasError: false });
    }
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    const retry = () => {
      this.props.onRetry();
      this.setState({ error: undefined, hasError: false });
    };
    return (
      <Empty>
        <EmptyDescription>{getErrorMessage(this.state.error)}</EmptyDescription>
        <Button type="button" variant="outline" onClick={retry}>
          다시 시도
        </Button>
      </Empty>
    );
  }
}

// 모달 명령이 있는 표만 관리자 모달 스토어를 읽는다.
const ModalCommandDataTable = <T, S extends string>({
  list,
  actions,
  ...props
}: Omit<DataTableProps<T, S>, "actions"> & {
  list: DataTableList<T, S>;
  actions: AdminDataTableActionsConfig<T>;
}) => {
  const openModal = useAdminModalStore((state) => state.openModal);
  const onRefreshed = () => void list.refresh();
  // command 타입이 행과 모달 입력의 호환을 보장한다.
  const openRowModal: OpenRowModal<T> = ({ modal }, item) =>
    openModal(
      modal,
      MODAL_PROPS_BUILDERS[modal](
        item as AdminRowModalRow<typeof modal>,
        onRefreshed,
      ),
    );

  return (
    <DataTable<T, S>
      list={list}
      actions={toDataTableActions(actions, openRowModal)}
      {...props}
    />
  );
};

const AdminDataTableContent = <T, S extends string>({
  endpoint,
  columns,
  filters,
  actions,
  ...props
}: AdminDataTableProps<T, S>) => {
  const list = useOffsetTableList<T, S, OffsetListParamSpec>({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });
  const tableProps = {
    list,
    columns,
    ...(filters?.length
      ? {
          filterGroup: {
            filters,
            values: list.query.params,
            onFilterChange: list.setParam,
          },
        }
      : {}),
    ...props,
  };

  if (actions?.commands.some((command) => command.kind === "modal")) {
    return <ModalCommandDataTable<T, S> {...tableProps} actions={actions} />;
  }
  return (
    <DataTable<T, S>
      {...tableProps}
      {...(actions ? { actions: toDataTableActions(actions) } : {})}
    />
  );
};

// 어드민 목록 표에 URL 상태와 SWR 조회를 연결한다.
// 첫 로딩은 Suspense, 조회 오류는 Error Boundary가 맡는다.
const AdminDataTable = <T, S extends string>(
  props: AdminDataTableProps<T, S>,
) => {
  const { endpoint, columns, filters, actions } = props;
  const { mutate } = useSWRConfig();
  // 훅과 같은 key로, 다시 시도할 때 그 key의 오류 캐시만 비운다.
  const key = useOffsetListKey({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });
  const headings = columns.map((column) => column.label);
  if (actions?.commands.length) headings.push(actions.label ?? "관리");

  return (
    <ListErrorBoundary
      resetKey={key}
      onRetry={() => void mutate(key, undefined, { revalidate: false })}
    >
      <Suspense fallback={<DataTableSkeleton headings={headings} />}>
        <AdminDataTableContent<T, S> {...props} />
      </Suspense>
    </ListErrorBoundary>
  );
};

export { AdminDataTable };
export type {
  AdminDataTableActionsConfig,
  AdminDataTableCommand,
  AdminDataTableModalCommand,
  AdminDataTableProps,
};
