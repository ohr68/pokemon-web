import { Seo } from '@/components/seo'
import { Link, useRouteError } from 'react-router-dom'

export function Error () {
  const error = useRouteError() as Error

  return (
    <>
      <Seo
        title='Error'
        description='An unexpected error occured'
        name='pizza.shop'
        type='user'
      />
      <div className='flex min-h-screen flex-col items-center justify-center gap-2 px-4 text-center'>
        <h1 className='text-4xl font-bold'>Whoops, algo aconteceu...</h1>
        <p className='text-accent-foreground'>
          Um erro aconteceu na aplicação, abaixo você encontra mais detalhes:
        </p>
        <pre className='max-w-full whitespace-pre-wrap [overflow-wrap:anywhere]'>{error?.message || JSON.stringify(error)}</pre>
        <p className='text-accent-foreground'>
          Voltar para o{' '}
          <Link to='/' className='text-sky-600 dark:text-sky-400'>
            Dashboard
          </Link>
        </p>
      </div>
    </>
  )
}
