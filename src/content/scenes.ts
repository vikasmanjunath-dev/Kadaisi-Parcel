// What each scene of the home film shows of the service itself: one line under the scene's purpose, linking to the page.
// Facts come from the service catalogue (services.ts) and the site's own pages; status follows the catalogue, so a planned
// service is never shown as live. Change the catalogue first, then this.
import { offering } from './services'

export type SceneService = { to: string; name: string; live: boolean; line: string }

const of = (slug: string, line: string): SceneService => {
  const o = offering(slug)
  if (!o) throw new Error(`no service ${slug}`)
  return { to: `/services/${slug}`, name: o.name, live: o.status === 'live', line }
}
const page = (to: string, name: string, line: string): SceneService => ({ to, name, live: true, line })

export const SCENE_SERVICE: Record<string, SceneService> = {
  depot: of('business-parcels', 'One account for a shop or office: up to 20 bookings an hour, each with its own tracking number and delivery code.'),
  boss: of('same-day', 'Express within 6 hours, Rush within 2, across Chennai. The fare is fixed before you confirm.'),
  lorry: of('van-and-mini-truck', 'Flat, covered space for bulky but light consignments, up to 30 kg a booking.'),
  tea: of('two-wheeler', 'Quick through traffic. Filter riders by vehicle, area and tags such as Documents, Food safe and Fragile care.'),
  specs: of('intercity', 'Chennai to nearby towns on fixed routes first, starting with Kanchipuram, Vellore and Puducherry, on one tracking number.'),
  men: page('/riders', 'Ride with Kadaisi', 'Bike, auto, van or mini truck: take requests when you choose to be on duty.'),
  flip: page('/track', 'Live tracking', 'Anyone with the tracking number (KP and 10 digits) can follow along. Names, phones and addresses stay hidden.'),
  eyes: of('full-truckload', 'A dedicated truck for one consignment between cities: choice of truck lengths, quote by route, verified vehicle and driver.'),
  touch: of('documents', 'Contracts, reports and forms carried by riders tagged Documents, and handed over only against the code.'),
  coin: page('/pricing', 'Fixed fares', 'Standard, Express or Rush. The whole fare is shown before you confirm.'),
  sunset: of('next-day', 'The Standard speed at the lowest fare, with the same tracking and delivery code.'),
  sunrise: of('ecommerce', 'For online sellers: bulk order upload, printable labels, store integrations and reattempts.'),
  handover: page('/safety', 'Code at the door', 'The parcel is released only when the receiver reads out the 4-digit code. Five wrong tries lock it.'),
  thanks: of('personal-courier', 'Send to family or friends in the city. The receiver needs no account.'),
  end: page('/services', 'All services', 'Parcels across Chennai today; trucks, outstation and international routes on the way.'),
}
