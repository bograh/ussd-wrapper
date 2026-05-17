import React, { useState } from 'react';
import { SafeAreaView, FlatList, View, Text, RefreshControl, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { repos } from '@/repositories';
import { TransactionRow } from '@/components/transaction-row';
import type { NetworkProvider } from '@/domain/network';
import { t } from '@/i18n/en';

export default function History() {
  const router = useRouter();
  const [filter, setFilter] = useState<NetworkProvider | 'all'>('all');

  const tx = useQuery({
    queryKey: ['transactions', filter],
    queryFn: () => repos().transactions.list(filter === 'all' ? {} : { network: filter }),
  });

  const pending = useQuery({
    queryKey: ['transactions', 'pending-recent'],
    queryFn: () => repos().transactions.listRecentPending(10 * 60 * 1000),
    refetchInterval: 30_000,
  });

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <View className="px-4 pt-4">
        <Text className="text-lg font-bold" style={{ color: '#1A1A1A' }}>
          {t.history.title}
        </Text>
        <View className="flex-row gap-2 mt-3">
          {(['all', 'mtn', 'telecel'] as const).map((id) => (
            <Pressable
              key={id}
              onPress={() => setFilter(id)}
              className="px-3 py-1.5 rounded-full"
              style={{ backgroundColor: filter === id ? '#1A1A1A' : '#F5F5F7' }}
            >
              <Text
                className="text-xs font-medium"
                style={{ color: filter === id ? '#FFFFFF' : '#1A1A1A' }}
              >
                {id === 'all' ? t.history.filterAll : id.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {pending.data && pending.data[0] ? (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/ussd-session/[id]',
              params: { id: pending.data![0].id },
            })
          }
          className="mx-4 mt-3 rounded-xl px-3 py-3"
          style={{ backgroundColor: '#FFCC00' }}
        >
          <Text className="text-xs font-semibold" style={{ color: '#1A1A1A' }}>
            {t.history.pendingBanner}
          </Text>
        </Pressable>
      ) : null}

      <FlatList
        data={tx.data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TransactionRow
            tx={item}
            onPress={(item) =>
              router.push({
                pathname: '/ussd-session/[id]',
                params: { id: item.id },
              })
            }
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, marginLeft: 16, backgroundColor: '#E5E5EA' }} />
        )}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={tx.isRefetching} onRefresh={() => tx.refetch()} />
        }
        ListEmptyComponent={
          <View className="items-center pt-16">
            <Text className="text-sm" style={{ color: '#6B6B70' }}>
              {t.history.empty}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
