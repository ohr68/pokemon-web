import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from 'react-oidc-context'
import { api } from '@/lib/axios'
import { isAxiosError } from 'axios'
import { Header } from '@/components/header'
import { LoginScreen } from '@/components/login-screen.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { TrophyNotifications } from '@/components/rewards/trophy-notifications.tsx'
import { BackToTop } from '@/components/back-to-top.tsx'

export function AppLayout () {
  const navigate = useNavigate()
  const location = useLocation()
  const auth = useAuth()

  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      response => response,
      error => {
        if (isAxiosError(error)) {
          const status = error.response?.status
          const code = error.response?.data.code

          if (status === 401 && code === 'UNAUTHORIZED') {
            navigate('/auth/sign-in', { replace: true })
          } else {
            throw error
          }
        }
      }
    )

    return () => {
      api.interceptors.response.eject(interceptorId)
    }
  }, [navigate])

  if (auth.isLoading) {
    return <PageLoading />
  }

  // Signed out, the whole app is the sign-in page, without the navbar. Shown instead of
  // redirecting automatically: an automatic sign-in would race with signing out.
  if (!auth.isAuthenticated) {
    return <LoginScreen returnTo={location.pathname + location.search} />
  }

  return (
    <div className='flex flex-col min-h-screen antialiased'>
      <Header />
      <TrophyNotifications />

      <div className='flex flex-1 flex-col gap-4 p-4 pt-6 sm:p-8 sm:pt-6'>
        <Outlet />
      </div>

      <BackToTop />
    </div>
  )
}
