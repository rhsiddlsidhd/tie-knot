import { Spinner } from "@/ui/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/components/ui/table";

interface DataTableSpinnerProps {
  headings: readonly string[];
}

// 목록의 첫 응답을 기다리는 동안 열 제목을 유지하고 행 자리 가운데에 Spinner를 보여준다.
const DataTableSpinner = ({ headings }: DataTableSpinnerProps) => (
  <Table>
    <TableHeader className="bg-muted border-b">
      <TableRow>
        {headings.map((heading, column) => (
          <TableHead key={column}>{heading}</TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody aria-label="목록 불러오는 중" aria-busy="true">
      <TableRow>
        <TableCell colSpan={headings.length}>
          <div className="flex h-48 items-center justify-center">
            <Spinner />
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

export { DataTableSpinner };
export type { DataTableSpinnerProps };
