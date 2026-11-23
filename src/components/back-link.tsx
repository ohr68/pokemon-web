import type { ComponentProps } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

// Returns to the page the player came from, with its filters. On a page opened directly
// there's nothing to go back to, so it follows the link.
export function BackLink (props: ComponentProps<typeof Link>) {
  const navigate = useNavigate()
  const { key } = useLocation()

  return (
    <Link
      {...props}
      onClick={(event) => {
        if (key === 'default') return

        event.preventDefault()
        navigate(-1)
      }}
    />
  )
}
