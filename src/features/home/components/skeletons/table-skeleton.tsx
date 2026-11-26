import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function TableSkeleton() {
  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200/80">
        <Skeleton className="h-5 w-36 bg-slate-200/80" />
        <Skeleton className="h-3.5 w-48 mt-2 bg-slate-100" />
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[150px] py-3.5 px-6">
                <Skeleton className="h-3 w-16 bg-slate-200/80" />
              </TableHead>
              <TableHead className="py-3.5 px-6">
                <Skeleton className="h-3 w-20 bg-slate-200/80" />
              </TableHead>
              <TableHead className="py-3.5 px-6">
                <Skeleton className="h-3 w-24 bg-slate-200/80" />
              </TableHead>
              <TableHead className="py-3.5 px-6">
                <Skeleton className="h-3 w-20 bg-slate-200/80" />
              </TableHead>
              <TableHead className="py-3.5 px-6">
                <Skeleton className="h-3 w-16 bg-slate-200/80" />
              </TableHead>
              <TableHead className="text-center py-3.5 px-6">
                <Skeleton className="h-3 w-20 mx-auto bg-slate-200/80" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index}>
                <TableCell className="py-4 px-6">
                  <Skeleton className="h-5 w-24 rounded-md bg-slate-200/70" />
                </TableCell>
                <TableCell className="py-4 px-6">
                  <Skeleton className="h-4 w-32 bg-slate-200/70" />
                </TableCell>
                <TableCell className="py-4 px-6">
                  <Skeleton className="h-4 w-28 bg-slate-100" />
                </TableCell>
                <TableCell className="py-4 px-6">
                  <Skeleton className="h-4 w-28 bg-slate-100" />
                </TableCell>
                <TableCell className="py-4 px-6">
                  <Skeleton className="h-6 w-20 rounded-full bg-slate-200/70" />
                </TableCell>
                <TableCell className="py-4 px-6">
                  <div className="flex items-center justify-center gap-1">
                    <Skeleton className="h-8 w-8 rounded-lg bg-slate-100" />
                    <Skeleton className="h-8 w-8 rounded-lg bg-slate-100" />
                    <Skeleton className="h-8 w-8 rounded-lg bg-slate-100" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50/70">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-36 rounded-xl bg-slate-200/70" />
          <div className="flex gap-1.5">
            <Skeleton className="h-8 w-8 rounded-lg bg-slate-200/70" />
            <Skeleton className="h-8 w-8 rounded-lg bg-slate-200/80" />
            <Skeleton className="h-8 w-8 rounded-lg bg-slate-200/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
