import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// A page opened by a link or a form starts at its top. A first load, back, forward and a link to a section keep their place.
export function TopOnArrival() {
  const { pathname, hash } = useLocation()
  const type = useNavigationType()
  useLayoutEffect(() => { if (type !== 'POP' && !hash) window.scrollTo(0, 0) }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
