import { AltArrowLeftIcon, AltArrowRightIcon } from '@solar-icons/react/linear';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { TRANSACTION_TYPE_CONFIG } from '../constants';
import type { WalletTransactionTableProps } from '../types';
import { BuildEarningRateLabel, FormatDateIndonesian, FormatRupiah } from '../utils/wallet-format';
import { WalletTransactionEmptyState } from './WalletTransactionEmptyState';

/**
 * Shared transaction history table displaying finalized mutations, reference codes, dates, and amounts
 * across both Brand and Creator wallets in a consistent 5-column ledger layout.
 *
 * @param props - Component properties.
 * @returns Rendered transaction table element.
 */
export function WalletTransactionTable({
  transactions,
  isLoading,
  page,
  totalPages,
  onPageChange,
  activeType = 'ALL',
  searchQuery = '',
  onResetSearch,
  className,
}: WalletTransactionTableProps) {
  const hasAnyRows = transactions.length > 0;
  const trimmedSearch = searchQuery.trim();
  const isFilterActive = trimmedSearch.length > 0 || activeType !== 'ALL';
  const cardClassName = cn('border-border/60 bg-card shadow-xs overflow-hidden', className);
  const skeletonRows = Array.from({ length: 5 });

  return (
    <Card className={cardClassName}>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="divide-y divide-border/40 p-4 space-y-3">
            {skeletonRows.map((_, index) => (
              <div key={index} className="flex items-center justify-between py-3">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        ) : !hasAnyRows ? (
          <div className="p-6">
            <WalletTransactionEmptyState
              hasFilter={isFilterActive}
              onResetFilter={onResetSearch}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-border/40 bg-muted/30 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 sm:px-6">Tanggal</th>
                  <th scope="col" className="px-4 py-3 sm:px-6">Kode</th>
                  <th scope="col" className="px-4 py-3 sm:px-6">Jenis Transaksi</th>
                  <th scope="col" className="px-4 py-3 sm:px-6">Deskripsi</th>
                  <th scope="col" className="px-4 py-3 text-left sm:px-6">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {transactions.map((txn) => {
                  const typeConfig = TRANSACTION_TYPE_CONFIG[txn.type] ?? {
                    label: txn.type,
                    sign: '',
                    badgeClass: 'text-foreground',
                  };
                  const formattedDate = FormatDateIndonesian(txn.transactionDate);
                  const formattedAmount = FormatRupiah(txn.amount);
                  const earningRateLabel = BuildEarningRateLabel(txn);
                  const typeLabelClassName = cn(
                    'text-xs font-medium',
                    typeConfig.badgeClass ?? 'text-foreground',
                  );
                  const amountCellClassName = cn(
                    'whitespace-nowrap px-4 py-3.5 text-left font-medium tabular-nums sm:px-6',
                    typeConfig.sign === '+'
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                  );

                  return (
                    <tr key={txn.id} className="transition-colors hover:bg-muted/20">
                      {/* Tanggal */}
                      <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground sm:px-6">
                        {formattedDate}
                      </td>

                      {/* Kode */}
                      <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-xs font-medium text-foreground sm:px-6">
                        {txn.referenceCode || '-'}
                      </td>

                      {/* Jenis Transaksi */}
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <span className={typeLabelClassName}>
                          {typeConfig.label}
                        </span>
                      </td>

                      {/* Deskripsi */}
                      <td className="max-w-sm px-4 py-3.5 text-xs text-muted-foreground sm:px-6">
                        <p className="truncate" title={txn.description}>
                          {txn.description}
                        </p>
                        {earningRateLabel ? (
                          <p className="mt-0.5 truncate text-[11px] tabular-nums text-muted-foreground/70">
                            {earningRateLabel}
                          </p>
                        ) : null}
                      </td>

                      {/* Saldo */}
                      <td className={amountCellClassName}>
                        {typeConfig.sign} {formattedAmount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {hasAnyRows && (
          <div className="flex items-center justify-between border-t border-border/40 px-4 py-3 sm:px-6">
            <span className="text-xs text-muted-foreground">
              Halaman {page} dari {totalPages}
            </span>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1 || isLoading}
                className="cursor-pointer text-xs h-8 rounded-lg border-border/60">
                <AltArrowLeftIcon className="mr-1 size-3.5" />
                Sebelumnya
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages || isLoading}
                className="cursor-pointer text-xs h-8 rounded-lg border-border/60">
                Selanjutnya
                <AltArrowRightIcon className="ml-1 size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
