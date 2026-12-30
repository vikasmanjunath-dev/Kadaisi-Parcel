import { OFFERINGS } from './services'
// All public-website copy. Every claim here describes something the product really does;
// add statistics, testimonials or new services only once they are true.
export const NAV = [
  { to: '/services', label: 'Services' }, { to: '/solutions', label: 'Solutions' }, { to: '/pricing', label: 'Pricing' },
  { to: '/partners', label: 'Partners' }, { to: '/support', label: 'Support' }, { to: '/contact', label: 'Contact' },
]

const ALL_FOOTER = [
  { title: 'Parcel delivery', links: [['/services/same-day', 'Same-day'], ['/services/next-day', 'Next-day'], ['/services/two-wheeler', 'Two-wheeler'], ['/services/documents', 'Documents'], ['/services/personal-courier', 'Personal courier']] },
  { title: 'Goods transport', links: [['/services/auto', 'Auto'], ['/services/van-and-mini-truck', 'Van and mini truck'], ['/services/heavy-goods', 'Heavy goods'], ['/services/house-shifting', 'Packers and movers'], ['/services/part-truckload', 'Part truckload'], ['/services/full-truckload', 'Full truckload']] },
  { title: 'Business', links: [['/business', 'For business'], ['/services/enterprise', 'Enterprise'], ['/services/ecommerce', 'E-commerce'], ['/services/warehousing', 'Warehousing'], ['/services/api', 'API'], ['/solutions', 'Industries']] },
  { title: 'Tools', links: [['/track', 'Track a parcel'], ['/how-it-works', 'How it works'], ['/pricing', 'Rate calculator'], ['/areas', 'Areas we serve'], ['/services', 'All services']] },
  { title: 'Partner', links: [['/partners', 'Partner programmes'], ['/riders', 'Ride with us'], ['/signup?role=rider', 'Rider sign up'], ['/login', 'Log in']] },
  { title: 'Help', links: [['/support', 'Support & FAQ'], ['/contact', 'Contact us'], ['/guides', 'Guides'], ['/prohibited-items', 'What you cannot send'], ['/safety', 'Fraud and safety']] },
  { title: 'Company', links: [['/world', 'Explore the 3D world'], ['/about', 'About us'], ['/careers', 'Careers'], ['/standards', 'Community standards'], ['/sitemap', 'Sitemap']] },
  { title: 'Policies', links: [['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/cancellation', 'Cancellation'], ['/cookies', 'Cookies and storage']] },
] as const

export const ALERT = 'Stay safe: we never send payment links by SMS, and we never ask for your password. Share the delivery code only when the parcel is in hand.'

export const SOLUTIONS = [
  { title: 'Personal parcels', text: 'Keys left behind, a gift across town, documents for family. Book in a few taps and follow it to the door.', cta: ['/signup', 'Send a parcel'] },
  { title: 'Shops and online sellers', text: 'Send today’s orders from your counter. Each one gets its own tracking number your buyer can check without an account.', cta: ['/business', 'See business use'] },
  { title: 'Riders and drivers', text: 'Go on duty when it suits you, see the route and price before you accept, and decline what you do not want.', cta: ['/riders', 'Ride with us'] },
] as const

export const FEATURES = [
  { title: 'Riders you can see', text: 'A live map shows who is on duty. Filter by vehicle, area or speciality and choose who to ask.' },
  { title: 'Price before you book', text: 'Distance, weight and speed set the fare. It is fixed when you confirm.' },
  { title: 'Code-verified handover', text: 'A parcel is marked delivered only after the receiver’s 4-digit code is entered.' },
  { title: 'Open tracking', text: 'Anyone with the tracking number sees the status. Names, phones and addresses stay hidden.' },
  { title: 'Numbers stay private', text: 'Contact details appear only after a rider accepts, and disappear once the parcel is delivered.' },
  { title: 'Block and report', text: 'Available on every rider and every job.' },
]
// only services that can be booked are linked by name; the rest sit together under "Coming soon"
const planned = new Set(OFFERINGS.filter((o) => o.status === 'planned').map((o) => `/services/${o.slug}`))
export const FOOTER = ALL_FOOTER.map((c) => ({ ...c, links: c.links.filter(([to]) => !planned.has(to)) })).filter((c) => c.links.length > 0)
  .map((c) => (c.title === 'Tools' ? { ...c, links: [...c.links, ['/services#coming-soon', 'Coming soon']] } : c))

export const VEHICLE_GUIDE = [
  { type: 'bike', title: 'Two-wheeler', text: 'Documents, food boxes and small parcels that fit in a carrier.' },
  { type: 'auto', title: 'Auto', text: 'Several cartons, or anything awkward on a bike.' },
  { type: 'van', title: 'Van', text: 'Larger or fragile consignments that need to travel flat and covered.' },
  { type: 'truck', title: 'Mini truck', text: 'Bulky items. Each booking is still limited to 30 kg today.' },
]

export const CAN_SEND = ['Documents and files', 'Clothes and textiles', 'Books and stationery', 'Packaged, sealed food', 'Gifts and personal items', 'Spare parts without oil or fuel']
export const CANNOT_SEND: { group: string; items: string }[] = [
  { group: 'Dangerous goods', items: 'Fireworks, explosives, ammunition, gas cylinders, fuel, paint thinners and other flammables.' },
  { group: 'Chemicals and biological material', items: 'Acids, poisons, radioactive material, medical samples and hazardous waste.' },
  { group: 'Restricted substances', items: 'Alcohol, tobacco, narcotics, prescription medicines and any contraband.' },
  { group: 'Money and valuables', items: 'Cash, bank cards, cheques, bullion, jewellery, gems, lottery tickets and securities.' },
  { group: 'Identity documents and originals', items: 'Passports, original certificates, antiques and works of art.' },
  { group: 'Living things', items: 'Pets, livestock, human or animal remains.' },
  { group: 'Weapons', items: 'Firearms, replicas, and bladed weapons.' },
]

export type Faq = { q: string; a: string }
export const FAQ_SEND: Faq[] = [
  { q: 'Can I keep a rider I liked?', a: 'Tap the star beside their name in Find. Starred riders come first and have their own filter. The stars are kept on this device only.' },
  { q: 'Where are the tracking numbers I looked up?', a: 'The tracking page lists the last five found on this device, with the status each had then. Clear removes them.' },
  { q: 'Can I print a record of a delivery?', a: 'Yes. Open a delivered parcel and choose Print delivery record. It shows the tracking number, route, weight, fare with GST, rider and delivery time, without addresses or phone numbers. It is not a tax invoice.' },
  { q: 'Where do you deliver?', a: 'Within Chennai. Both pickup and drop must be inside the service area.' },
  { q: 'How heavy can a parcel be?', a: 'Up to 30 kg for each booking.' },
  { q: 'How is the price worked out?', a: 'A base fare for the speed you choose, a per-km charge on the estimated road distance, and ₹15 for each kilogram after the first. Fares include GST.' },
  { q: 'How do I pay?', a: 'In person. Online payment is not available yet.' },
  { q: 'Who picks up my parcel?', a: 'A rider you choose from the live map or the rider list. The rider can accept or decline.' },
  { q: 'What if a rider declines?', a: 'Ask another rider straight away. You can ask the same rider again after 24 hours.' },
  { q: 'Can I cancel?', a: 'Yes, until the rider picks the parcel up.' },
  { q: 'What is the delivery code?', a: 'Four digits shown on your parcel page. Give it to the receiver. After five wrong attempts it locks.' },
  { q: 'Is my parcel insured?', a: 'No insurance cover is offered at present. Do not send items you cannot afford to lose.' },
  { q: 'Does the receiver need an account?', a: 'No. The tracking number is enough to follow the parcel.' },
]
export const FAQ_MORE: Faq[] = [
  { q: 'What does the tracking number look like?', a: 'KP followed by 10 digits.' },
  { q: 'Is there a limit on bookings?', a: 'Up to 20 bookings and 20 pickup requests an hour for each account.' },
  { q: 'Can I change an address after booking?', a: 'Not in the app. Cancel before pickup and book again.' },
  { q: 'Which areas can I choose?', a: 'T. Nagar, Adyar, Anna Nagar, Velachery, Mylapore, Guindy, Porur, Tambaram, Perambur and Egmore.' },
  { q: 'Do you deliver outside Chennai?', a: 'Not yet. Outstation and international delivery are planned.' },
  { q: 'How do I delete my account?', a: 'Open Profile, type DELETE and confirm. It cannot be undone, and waits if a parcel is in transit.' },
]
export const FAQ_RIDE: Faq[] = [
  { q: 'How do I get to an address?', a: 'On a job you have accepted, the arrow beside each address opens directions in Google Maps.' },
  { q: 'What do I need to sign up?', a: 'An email address, an Indian mobile number, and the type and registration number of your vehicle.' },
  { q: 'When is my location shared?', a: 'Only while you are on duty with the app open. It is rounded to about 10 m and only your latest position is kept.' },
  { q: 'Can I browse without being seen?', a: 'Yes. Ghost mode hides your pin.' },
  { q: 'Must I accept every request?', a: 'No. You can decline, and you can release a job any time before pickup.' },
  { q: 'Who sees my vehicle number?', a: 'Nobody else. It is stored privately.' },
]

export const SEND_STEPS = [
  ['Book', 'Choose pickup and drop areas, add addresses and the receiver, pick a speed.'],
  ['Request a rider', 'Open the live map, tap a pin and send a pickup request.'],
  ['Hand over', 'Once accepted, call the rider if needed and hand over the parcel.'],
  ['Track and receive', 'Follow the status. The receiver’s code completes the delivery.'],
]
export const RIDE_STEPS = [
  ['Sign up as a rider', 'Add your vehicle type and registration.'],
  ['Go on duty', 'Agree to location sharing and switch on when you are ready.'],
  ['Accept a request', 'Review the areas, weight and fare first.'],
  ['Deliver', 'Update each step and enter the receiver’s code at the door.'],
]
export const BUSINESS_USE = [
  ['Pharmacies and clinics', 'Reports and non-prescription supplies. Medicines that need a prescription are not accepted.'],
  ['Boutiques and tailors', 'Fittings, alterations and finished orders.'],
  ['Bakers and home kitchens', 'Sealed, packaged food on the Rush option.'],
  ['Offices and professionals', 'Contracts, printouts and samples between branches.'],
  ['Repair shops', 'Spare parts to the bench and finished jobs back.'],
  ['Online sellers', 'Same-city orders with a tracking number for every buyer.'],
]

export type Doc = { heading: string; body: string }[]
export const PRIVACY: Doc = [
  { heading: 'What we collect', body: 'Your name, email, mobile number, area and role. Riders also give a vehicle type and registration and may add a photo, specialities and a short bio. Bookings hold addresses, receiver name and phone, weight and status.' },
  { heading: 'Location', body: 'Only riders share location, only after agreeing, and only while on duty. Positions are rounded to about 10 m, limited to the service area, and each new one replaces the last. A pin stops showing within 3 minutes.' },
  { heading: 'Who can see what', body: 'Riders’ names, vehicle type, area, specialities and bio are visible to signed-in users. Addresses and receiver details are visible to the sender and the assigned rider. If the rider taps the directions button, that one address is opened in Google Maps. Anyone who has a parcel’s tracking number can see its status, service, the two areas (not street addresses) and the time of each step; nothing else. Phone and email appear only between an accepted pair, and only if you allow it. The map is drawn with OpenStreetMap tiles, so your browser requests them from OpenStreetMap.' },
  { heading: 'Enquiries', body: 'If you send the contact or register-interest form, we store the name, mobile number, email and message you typed, to reply to you. It is not linked to an account, so deleting an account does not remove it. Ask us and we will.' },
  { heading: 'Error reports', body: 'If a page fails in your browser, it sends us the error message, the page address without anything after the question mark, and the site version. No name, account or IP address is stored with it; email addresses, sign-in tokens, link parameters, phone numbers and other long numbers are removed, and reports are deleted after 30 days.' },
  { heading: 'Deleting your data', body: 'Delete your account from your profile. Your profile, location, requests and the parcels you booked are removed. A rider’s name is detached from past deliveries. Deletion waits while a parcel is in transit.' },
]
export const TERMS: Doc = [
  { heading: 'The service', body: 'Kadaisi Parcel connects people sending parcels in Chennai with riders. Delivery times shown are targets, not guarantees.' },
  { heading: 'Your responsibilities', body: 'Pack parcels securely, declare weight honestly, give correct details and never send prohibited items. Riders must hold a valid licence and the documents their vehicle requires.' },
  { heading: 'Fares and payment', body: 'The fare is fixed at booking, includes GST and is paid in person.' },
  { heading: 'Liability', body: 'No insurance cover is offered at present.' },
  { heading: 'Accounts', body: 'Abuse, fraud or unsafe conduct can lead to an account being removed.' },
]
export const SAFETY: Doc = [
  { heading: 'Payment links', body: 'We do not send payment links by SMS, chat or email. Treat any such message as fraud.' },
  { heading: 'Codes and passwords', body: 'We never ask for your password. The delivery code is for the receiver to give the rider at handover, never over a phone call beforehand.' },
  { heading: '“Delivery failed” messages', body: 'Check the status with your tracking number on this website instead of following links in a message.' },
  { heading: 'If something feels wrong', body: 'Use Report on the rider or customer in the app, and Block to stop further contact. In an emergency, call the police on 112.' },
]

/** What the sender sees at each step of a parcel's journey (tracking page, How it works, Support). */
export const WHAT_YOU_SEE: Record<string, string> = {
  booked: 'Your booking is saved with a tracking number and the fare you were quoted. No rider has it yet.',
  accepted: 'A rider you asked has accepted. Their name and number appear, so you can agree on pickup.',
  picked_up: 'The parcel is with the rider.',
  in_transit: 'The rider is on the way to the drop address.',
  delivered: 'The receiver gave the 4-digit code and the delivery is closed. Contact details disappear.',
}
