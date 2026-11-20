import { HelmetProvider, Helmet } from '@dr.pogodin/react-helmet'
import { Toaster } from 'sonner'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from 'react-oidc-context'
import type { User } from 'oidc-client-ts'

import './styles/styles.css'
import { router } from './routes'
import { ThemeProvider } from './components/theme/theme-provider'
import { queryClient } from './lib/react-query'
import { userManager, type SignInState } from './lib/auth'

// Keycloak sends the user back to /auth/callback; once the code is exchanged for
// tokens, continue to the page where sign-in started.
function onSigninCallback (user: User | undefined) {
  const { returnTo } = (user?.state ?? {}) as SignInState

  router.navigate(returnTo ?? '/', { replace: true })
}

export function App () {
  return (
    <HelmetProvider>
      <Helmet titleTemplate='%s | pokemon.app' />
      <ThemeProvider storageKey='pokemonapp-theme' defaultTheme='dark'>
        <Toaster richColors theme='system' />
        {/* Only /auth/callback is pokemon-web's own sign-in return; /play handles FireRed's. */}
        <AuthProvider
          userManager={userManager}
          onSigninCallback={onSigninCallback}
          skipSigninCallback={window.location.pathname !== '/auth/callback'}
        >
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
          </QueryClientProvider>
        </AuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  )
}
