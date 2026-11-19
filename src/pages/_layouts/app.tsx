import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { api } from '@/lib/axios'
import { isAxiosError } from 'axios'
import { Header } from '@/components/header'

export function AppLayout () {
  const navigate = useNavigate()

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

  return (
    <div className='flex flex-col min-h-screen antialiased'>
      <Header />

      <div className='flex flex-1 flex-col gap-4 p-4 pt-6 sm:p-8 sm:pt-6'>
        <Outlet />
      </div>
    </div>
  )
}
