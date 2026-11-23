import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Seo } from '@/components/seo.tsx'
import { Button } from '@/components/ui/button.tsx'
import { fetchManagedOffers } from '@/api/pokehub/economy.ts'
import { AdminOnly } from '../admin-only.tsx'
import { AdminTabs } from '../admin-tabs.tsx'
import { ItemOffersAdmin } from './item-offers-admin.tsx'
import { NewOfferForm } from './new-offer-form.tsx'
import { OFFERS_KEY } from './offers-key.ts'
import { OfferRow } from './offer-row.tsx'

export function ShopAdmin () {
  return (
    <AdminOnly>
      <ShopAdminPage />
    </AdminOnly>
  )
}

function ShopAdminPage () {
  const offers = useQuery({ queryKey: OFFERS_KEY, queryFn: fetchManagedOffers })
  const [isCreating, setIsCreating] = useState(false)

  return (
    <>
      <Seo title='Admin · Loja' description='Gerencie as ofertas da loja' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <AdminTabs />

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-3xl font-bold tracking-tight'>Loja</h1>
          {!isCreating && <Button onClick={() => setIsCreating(true)}><Plus className='size-4' /> Nova oferta</Button>}
        </div>

        {isCreating && <NewOfferForm onDone={() => setIsCreating(false)} />}

        <div className='flex flex-col divide-y rounded-2xl border'>
          {offers.data?.length === 0 && <p className='p-5 text-sm text-muted-foreground'>Nenhuma oferta ainda.</p>}
          {offers.data?.map((offer) => <OfferRow key={offer.id} offer={offer} />)}
        </div>

        <ItemOffersAdmin />
      </div>
    </>
  )
}
