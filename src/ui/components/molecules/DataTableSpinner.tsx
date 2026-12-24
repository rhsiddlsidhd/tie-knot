import {
  DataTableFrame,
  type DataTableFrameProps,
} from "@/ui/components/molecules/DataTableFrame";
import { Spinner } from "@/ui/components/ui/spinner";
import { TableBody, TableCell, TableRow } from "@/ui/components/ui/table";

type DataTableSpinnerProps<S extends string> = Omit<
  DataTableFrameProps<S>,
  "children"
>;

// 목록의 첫 응답을 기다리는 동안 열 제목을 유지하고 행 자리 가운데에 Spinner를 보여준다.
const DataTableSpinner = <S extends string>(
  props: DataTableSpinnerProps<S>,
) => (
  <DataTableFrame {...props}>
    <TableBody aria-label="목록 불러오는 중" aria-busy="true">
      <TableRow>
        <TableCell colSpan={props.columns.length + Number(props.hasActions)}>
          <div className="flex h-48 items-center justify-center">
            <Spinner />
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
  </DataTableFrame>
);

export { DataTableSpinner };
export type { DataTableSpinnerProps };
