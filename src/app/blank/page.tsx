import { notFound } from 'next/navigation'

/** Somewhere for the browser tests to navigate to. Development only: delete once the app has a second real page. */
export default function Blank() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <p>Blank page for tests.</p>
}
