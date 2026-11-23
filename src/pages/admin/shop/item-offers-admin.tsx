import { useQuery } from '@tanstack/react-query'
import { fetchManagedItemOffers } from '@/api/pokehub/economy.ts'
import { ItemOfferRow } from './item-offer-row.tsx'
import { NewItemOfferForm } from './new-item-offer-form.tsx'

export function ItemOffersAdmin () {
  const offers = useQuery({ queryKey: ['pokehub', 'admin', 'shop', 'items'], queryFn: fetchManagedItemOffers })

  return (
    <section className='flex flex-col gap-4'>
      <h2 className='text-2xl font-bold tracking-tight'>Itens</h2>

      <NewItemOfferForm />

      <div className='flex flex-col divide-y rounded-2xl border'>
        {offers.data?.length === 0 && <p className='p-5 text-sm text-muted-foreground'>Nenhum item à venda ainda.</p>}
        {offers.data?.map((offer) => <ItemOfferRow key={offer.id} offer={offer} />)}
      </div>
    </section>
  )
}
