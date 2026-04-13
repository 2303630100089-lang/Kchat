'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { ThemeProvider } from 'next-themes'
import { useState } from 'react'

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data is considered fresh for 2 minutes → no refetch on component mount
        staleTime: 1000 * 60 * 2,
        // Keep unused data in cache for 24 hours (helps offline)
        gcTime: 1000 * 60 * 60 * 24,
        // Don't refetch just because the user switches back to the tab
        refetchOnWindowFocus: false,
        // Retry failed requests up to 2 times (reduced from default 3 for speed)
        retry: (failureCount, error: any) => {
          const status = error?.status
          const code = error?.code || error?.cause?.code

          if (status === 401 || status === 403) return false
          if (code === 'ERR_NETWORK' || code === 'ECONNREFUSED') return false
          if (!status && typeof window !== 'undefined' && !navigator.onLine) return false

          return failureCount < 1
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
        // Keep showing stale cached data while fetching in the background
        placeholderData: (prev: any) => prev,
      },
    },
  })
}

// Singleton on client, new instance on server (avoids shared state between requests)
let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === 'undefined') return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

function getPersister() {
  if (typeof window === 'undefined') return null

  try {
    const storage = window.localStorage
    const testKey = '__superapp_persist_test__'
    storage.setItem(testKey, '1')
    storage.removeItem(testKey)

    return createSyncStoragePersister({
      storage,
      key: 'superapp-query-cache',
    })
  } catch (error) {
    console.warn('Falling back to non-persistent query cache.', error)
    return null
  }
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(getQueryClient)
  const [persister] = useState(getPersister)

  if (!persister) {
    // SSR — use standard provider without persistence
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister,
          maxAge: 1000 * 60 * 60 * 24, // 24 hours
          buster: 'v1',
        }}
      >
        {children}
      </PersistQueryClientProvider>
    </ThemeProvider>
  )
}
