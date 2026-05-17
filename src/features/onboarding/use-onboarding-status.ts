import { useQuery } from '@tanstack/react-query';
import { repos } from '@/repositories';

export function useOnboardingStatus() {
  return useQuery({
    queryKey: ['onboarding-status'],
    queryFn: async () => {
      const wallets = await repos().wallets.list();
      return { complete: wallets.length > 0, walletCount: wallets.length };
    },
  });
}
