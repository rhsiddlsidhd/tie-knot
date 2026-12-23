import { Skeleton } from "@/ui/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/components/ui/table";

interface DataTableSkeletonProps {
  headings: readonly string[];
}

const DATA_TABLE_SKELETON_ROW_COUNT = 5;

// 목록 표의 첫 응답을 기다리는 동안 같은 배치로 자리를 잡는다.
const DataTableSkeleton = ({ headings }: DataTableSkeletonProps) => (
  <div className="space-y-4">
    <div className="flex justify-end">
      <Skeleton className="h-9 w-full sm:max-w-sm" />
    </div>
    <Table>
      <TableHeader className="bg-muted border-b">
        <TableRow>
          {headings.map((heading, column) => (
            <TableHead key={column}>{heading}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody aria-label="목록 불러오는 중" aria-busy="true">
        {Array.from({ length: DATA_TABLE_SKELETON_ROW_COUNT }, (_, row) => (
          <TableRow key={row}>
            {headings.map((_, column) => (
              <TableCell key={column}>
                <Skeleton className="h-5 w-full" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

export { DataTableSkeleton };
export type { DataTableSkeletonProps };
