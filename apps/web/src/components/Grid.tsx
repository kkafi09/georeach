import type { ReactNode } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { Empty } from './Data'
export function Grid({
  heads,
  rows,
  empty = 'Tidak ada hasil untuk filter ini.',
}: {
  heads: ReactNode[]
  rows: ReactNode[][]
  empty?: string
}) {
  return rows.length ? (
    <Table>
      <TableHeader>
        <TableRow>
          {heads.map((h, i) => (
            <TableHead
              key={i}
              className="text-xs text-muted-foreground bg-muted first:rounded-l-lg last:rounded-r-lg"
            >
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, i) => (
          <TableRow key={i}>
            {row.map((c, j) => (
              <TableCell className="py-3 text-[13px]" key={j}>
                {c}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ) : (
    <Empty>{empty}</Empty>
  )
}
