import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { payoutPolicy, payouts as initialPayouts, wallet as initialWallet } from '../lib/data';
import type { Payout } from '../lib/types';

interface WalletContextValue {
  availableMinor: number;
  reservedMinor: number;
  processingMinor: number;
  payouts: Payout[];
  requestPayout: (amountMinor: number) => Payout | null;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [availableMinor, setAvailableMinor] = useState(initialWallet.availableBalanceMinor);
  const [reservedMinor, setReservedMinor] = useState(initialWallet.reservedBalanceMinor);
  const [processingMinor, setProcessingMinor] = useState(initialWallet.processingPayoutMinor);
  const [payoutList, setPayoutList] = useState<Payout[]>(initialPayouts);

  const requestPayout = useCallback(
    (amountMinor: number): Payout | null => {
      if (amountMinor <= 0 || amountMinor > availableMinor) return null;
      const feeMinor = payoutPolicy.feeMinor;
      const nextNumber = 1210 + payoutList.length;
      const payout: Payout = {
        id: `payout-${nextNumber}`,
        ref: `PO-2026-${nextNumber}`,
        amountMinor,
        feeMinor,
        netMinor: amountMinor - feeMinor,
        methodAr: payoutPolicy.destinationAr,
        methodEn: payoutPolicy.destinationEn,
        status: 'reviewing',
        requestedAt: new Date().toISOString(),
      };
      setAvailableMinor((value) => value - amountMinor);
      setReservedMinor((value) => value + amountMinor);
      setProcessingMinor((value) => value + amountMinor);
      setPayoutList((list) => [payout, ...list]);
      return payout;
    },
    [availableMinor, payoutList.length],
  );

  const value = useMemo(
    () => ({ availableMinor, reservedMinor, processingMinor, payouts: payoutList, requestPayout }),
    [availableMinor, reservedMinor, processingMinor, payoutList, requestPayout],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside WalletProvider');
  return ctx;
}
