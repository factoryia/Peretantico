import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export function UserSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="px-4">
              <Skeleton className="h-3 w-20" />
            </TableHead>
            <TableHead className="px-4">
              <Skeleton className="h-3 w-12" />
            </TableHead>
            <TableHead className="px-4">
              <Skeleton className="h-3 w-24" />
            </TableHead>
            <TableHead className="px-4">
              <Skeleton className="h-3 w-16" />
            </TableHead>
            <TableHead className="px-4">
              <Skeleton className="ml-auto h-3 w-8" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 8 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-4 w-36" />
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <Skeleton className="h-5 w-20 rounded-md" />
              </TableCell>
              <TableCell className="px-4 py-3">
                <Skeleton className="h-4 w-48" />
              </TableCell>
              <TableCell className="px-4 py-3">
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell className="px-4 py-3">
                <Skeleton className="ml-auto h-8 w-8 rounded-md" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
