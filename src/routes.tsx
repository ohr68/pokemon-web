import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from './pages/_layouts/app'
import { Error } from './pages/error'
import { AuthLayout } from '@/pages/_layouts/auth.tsx'
import { SignIn } from '@/pages/auth/sign-in.tsx'
import { SignUp } from '@/pages/auth/sign-up.tsx'
import { AuthCallback } from '@/pages/auth/auth-callback.tsx'
import { MyPokemon } from '@/pages/app/my-pokemon/my-pokemon.tsx'
import { OwnedPokemonDetails } from '@/pages/app/my-pokemon/owned-pokemon-details.tsx'
import { Trainer } from '@/pages/app/trainer/trainer.tsx'
import { Trades } from '@/pages/app/trades/trades.tsx'
import { Play } from '@/pages/app/play/play.tsx'
import { Games } from '@/pages/app/play/games.tsx'
import { GamesAdmin } from '@/pages/admin/games/games-admin.tsx'
import { GameAdmin } from '@/pages/admin/games/game-admin.tsx'
import { ShopAdmin } from '@/pages/admin/shop/shop-admin.tsx'
import { SystemAdmin } from '@/pages/admin/system/system-admin.tsx'
import { UsersAdmin } from '@/pages/admin/users/users-admin.tsx'
import { Shop } from '@/pages/app/shop/shop.tsx'
import { Pokedex } from '@/pages/app/pokedex/pokedex.tsx'
import { PokemonDetails } from '@/pages/app/pokedex/pokemon-details.tsx'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <Error />,
    children: [
      { path: '/', element: <Pokedex /> },
      { path: '/details/:name', element: <PokemonDetails /> },
      { path: '/my-pokemon', element: <MyPokemon /> },
      { path: '/my-pokemon/:pokemonId', element: <OwnedPokemonDetails /> },
      { path: '/trainer', element: <Trainer /> },
      { path: '/trades', element: <Trades /> },
      { path: '/play', element: <Games /> },
      { path: '/play/:slug', element: <Play /> },
      { path: '/admin/games', element: <GamesAdmin /> },
      { path: '/admin/games/:gameId', element: <GameAdmin /> },
      { path: '/shop', element: <Shop /> },
      { path: '/admin/shop', element: <ShopAdmin /> },
      { path: '/admin/system', element: <SystemAdmin /> },
      { path: '/admin/users', element: <UsersAdmin /> }
    ]
  },
  // The sign-in page has its own full-screen layout.
  { path: '/auth/sign-in', element: <SignIn /> },
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { path: 'sign-up', element: <SignUp /> },
      { path: 'callback', element: <AuthCallback /> }
    ]
  }
])
