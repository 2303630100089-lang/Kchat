import { useEffect } from 'react'
import useAuthStore from '@/store/useAuthStore'
import { useRouter, usePathname } from 'next/navigation'
import api from '@/services/api'

export const useAuth = (requireAuth = true) => {
  const { user, token, setAuth, logout, hasHydrated, setHasHydrated } = useAuthStore()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (hasHydrated || typeof window === 'undefined') return
    const fallback = window.setTimeout(() => setHasHydrated(true), 250)
    return () => window.clearTimeout(fallback)
  }, [hasHydrated, setHasHydrated])

  useEffect(() => {
    if (!hasHydrated || !token || !user?.id || user?.name) return
    
    const controller = new AbortController()
    const fetchProfile = async () => {
      try {
        const profileRes = await api.get(`/users/profile/${user.id}`, {
          signal: controller.signal,
        }).catch(() => null)
        const profile = profileRes?.data?.data
        if (profile) {
          const resolvedName =
            profile?.name || profile?.username || user?.email?.split('@')[0] || 'User'
          setAuth(
            {
              id: user.id,
              email: profile?.email || user?.email,
              name: resolvedName,
              avatar: profile?.avatar,
            },
            token
          )
        }
      } catch (err: any) {
        if (err?.name !== 'CanceledError' && err?.name !== 'AbortError') {
          console.error('Profile fetch failed', err)
        }
      }
    }
    
    fetchProfile()
    return () => controller.abort()
  }, [hasHydrated, token, user?.id, user?.name, setAuth])

  useEffect(() => {
    if (!hasHydrated || !pathname) return

    const isAuthRoute =
      pathname.startsWith('/login') || pathname.startsWith('/register')

    const navigate = (to: string) => {
      router.replace(to)
    }

    if (requireAuth && !token) {
      if (!isAuthRoute) navigate('/login')
    } else if (token && isAuthRoute) {
      navigate('/')
    }
  }, [token, requireAuth, pathname, hasHydrated, router])

  return { user, token, logout, isReady: hasHydrated, isAuthenticated: !!token }
}
