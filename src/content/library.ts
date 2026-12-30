// Longer-form website content: industries, guides, partner programmes and policies.
import type { Doc } from './site'

export const INDUSTRIES: { title: string; text: string }[] = [
  { title: 'Clothing and boutiques', text: 'Alterations, fittings and finished orders to customers the same day.' },
  { title: 'Home bakers and kitchens', text: 'Sealed, packaged food on Rush, with riders tagged Food safe.' },
  { title: 'Electronics repair', text: 'Small spares to the bench and accessories to the customer. Phones and laptops are not accepted.' },
  { title: 'Print and stationery', text: 'Proofs, visiting cards, banners that roll, and bound reports.' },
  { title: 'Professional offices', text: 'Agreements and files between branches, clients and auditors.' },
  { title: 'Clinics and diagnostics', text: 'Printed reports and non-medical supplies. Samples and medicines are not accepted.' },
  { title: 'Florists and gift shops', text: 'Time-it-right deliveries for birthdays and occasions.' },
  { title: 'Hardware and spares', text: 'Clean, dry parts up to 30 kg between stores and sites.' },
]

export type Guide = { slug: string; title: string; summary: string; sections: Doc }
export const GUIDES: Guide[] = [
  { slug: 'pack-a-parcel', title: 'How to pack a parcel', summary: 'Five minutes that prevent most damage.', sections: [
    { heading: 'Pick the right box', body: 'Use a sturdy box slightly larger than the item. A weak or reused box that bends when pressed will not survive a bike carrier.' },
    { heading: 'Fill the gaps', body: 'Wrap the item, then fill empty space with paper or foam so nothing moves when you shake the box gently.' },
    { heading: 'Seal and label', body: 'Tape every seam. Write the receiver’s area and name on the outside and remove old labels.' },
    { heading: 'Weigh it honestly', body: 'The fare uses the weight you declare, rounded up to the next kilogram after the first.' },
    { heading: 'Rain', body: 'Put paper and cloth inside a plastic bag before boxing it.' },
  ] },
  { slug: 'choose-a-vehicle', title: 'Choosing the right vehicle', summary: 'Bike, auto, van or mini truck.', sections: [
    { heading: 'Bike', body: 'For anything that fits in a backpack or rear carrier. Usually the easiest to find.' },
    { heading: 'Auto', body: 'For a few cartons or items that should stay upright.' },
    { heading: 'Van or mini truck', body: 'For wide or long items that are still within 30 kg.' },
    { heading: 'When unsure', body: 'Send the request to a rider and call after they accept. A rider can release the job before pickup if it will not fit.' },
  ] },
  { slug: 'send-food', title: 'Sending food safely', summary: 'Keep it sealed, upright and quick.', sections: [
    { heading: 'Seal it', body: 'Only packaged, sealed food. Use leak-proof containers and a second bag.' },
    { heading: 'Choose Rush', body: 'Shorter time in transit matters more than a lower fare.' },
    { heading: 'Choose a Food safe rider', body: 'Filter riders by the Food safe tag on the map.' },
    { heading: 'Tell the receiver', body: 'Share the tracking number so someone is at the door.' },
  ] },
  { slug: 'avoid-delivery-scams', title: 'Avoiding delivery scams', summary: 'Spot fake messages before they cost you.', sections: [
    { heading: 'Fake failed-delivery texts', body: 'Do not open links in a message claiming your delivery failed. Check your tracking number on this website.' },
    { heading: 'Payment requests', body: 'We do not send payment links. Fares are paid in person.' },
    { heading: 'Code requests', body: 'Nobody should ask for the delivery code over the phone before the parcel arrives.' },
    { heading: 'Report it', body: 'Use Report in the app, and call 112 in an emergency.' },
  ] },
  { slug: 'first-booking', title: 'Your first booking', summary: 'From sign-up to handover.', sections: [
    { heading: 'Create an account', body: 'Choose “I send parcels” and add your name, mobile number, email and password.' },
    { heading: 'Book', body: 'Pick the areas, add both addresses, the receiver, weight and speed. Check the total and confirm.' },
    { heading: 'Request a rider', body: 'Open the live map or the rider list and send a request. Wait for the rider to accept.' },
    { heading: 'Share the code', body: 'Send the receiver the 4-digit code so they can give it to the rider at the door.' },
  ] },
  { slug: 'track-a-parcel', title: 'Tracking a parcel', summary: 'Where to look and what each status means.', sections: [
    { heading: 'Where to look', body: 'Open the Track page and type the tracking number, which is KP followed by 10 digits. No account is needed.' },
    { heading: 'What the statuses mean', body: 'Booked: saved, no rider yet. Rider assigned: a rider accepted. Picked up: the parcel is with the rider. On the way: heading to the drop. Delivered: the receiver’s code was entered.' },
    { heading: 'What others can see', body: 'Anyone with the number sees the status only. Names, phones and addresses stay hidden.' },
    { heading: 'If it seems stuck', body: 'Open the parcel from your dashboard to see the rider’s contact details, or use Report on the parcel page. See Support for more.' },
  ] },
  { slug: 'receive-a-parcel', title: 'Receiving a parcel', summary: 'What the receiver needs to do.', sections: [
    { heading: 'You do not need an account', body: 'The sender gives you the tracking number, so you can follow the parcel on this website.' },
    { heading: 'The delivery code', body: 'The sender also gives you a 4-digit code. Say it to the rider at the door, once the parcel is in your hands.' },
    { heading: 'Never before', body: 'Do not read the code out over a phone call or message. It is not needed until the rider is with you. Five wrong tries lock it.' },
    { heading: 'Check the parcel', body: 'Look at the parcel before you give the code. Once it is entered, the delivery is closed.' },
  ] },
  { slug: 'choose-a-speed', title: 'Choosing a speed', summary: 'Standard, Express or Rush.', sections: [
    { heading: 'Standard: next day', body: 'The lowest fare, for anything that can wait until the next day.' },
    { heading: 'Express: within 6 hours', body: 'For parcels needed the same day.' },
    { heading: 'Rush: within 2 hours', body: 'The highest fare, for urgent parcels. Sealed, packaged food is best sent on this option.' },
    { heading: 'Times are targets', body: 'They are not guarantees. The fare is shown before you book and is fixed once you confirm.' },
  ] },
  { slug: 'late-or-damaged', title: 'If a parcel is late or damaged', summary: 'What to do, and what we cannot do.', sections: [
    { heading: 'Late', body: 'Check the status with your tracking number. Times are targets, not guarantees. If a rider has accepted, open the parcel to see their contact details and ask for an update.' },
    { heading: 'Damaged', body: 'Look at the parcel before you give the delivery code. Once the code is entered, the delivery is closed. If something is wrong, do not give the code, and use Report on the parcel page.' },
    { heading: 'Lost', body: 'Use Report on the parcel page, then write to us with the tracking number from the Contact page.' },
    { heading: 'What we cannot do', body: 'No insurance cover is offered at present, so we cannot promise compensation. Do not send items you cannot afford to lose.' },
  ] },
  { slug: 'rider-first-day', title: 'A rider’s first day', summary: 'Going on duty and closing a delivery.', sections: [
    { heading: 'Before you start', body: 'Check your documents, fuel, phone charge and a dry bag.' },
    { heading: 'Go on duty', body: 'Switch on, agree to location sharing and keep the app open. Customers cannot see you once it is closed.' },
    { heading: 'Accept carefully', body: 'Look at the areas, weight and fare. Decline anything you cannot carry safely.' },
    { heading: 'Finish', body: 'Mark picked up, then on the way. At the door, enter the receiver’s code.' },
  ] },
]

export const PARTNERS = [
  { title: 'Ride with your own vehicle', status: 'live', text: 'Bike, auto, van or mini truck. Take requests when you choose to be on duty.', to: '/riders', cta: 'Rider details' },
  { title: 'Fleet owners', status: 'planned', text: 'Add several vehicles and drivers under one owner account, with a view of trips and earnings.', to: '/contact?topic=Fleet%20owner', cta: 'Register interest' },
  { title: 'Pickup and drop points', status: 'planned', text: 'Shops that accept parcels from neighbours and hand them to riders.', to: '/contact?topic=Pickup%20point', cta: 'Register interest' },
  { title: 'Franchise', status: 'planned', text: 'Run local pickup and delivery for an area. We will never ask for money by phone or message to “reserve” a franchise.', to: '/contact?topic=Franchise', cta: 'Register interest' },
] as const

export const CANCELLATION: Doc = [
  { heading: 'Before a rider accepts', body: 'Cancel the request or the whole booking at any time from the parcel page.' },
  { heading: 'After acceptance, before pickup', body: 'You can release the rider and ask another, or cancel the booking. A rider can also release the job.' },
  { heading: 'After pickup', body: 'The booking cannot be cancelled in the app. Speak to the rider.' },
  { heading: 'Refunds', body: 'No money is taken online, so there is nothing to refund through this website. Fares are settled in person.' },
]
export const COOKIES: Doc = [
  { heading: 'What this site stores', body: 'Your browser’s local storage holds your sign-in session and your light or dark theme choice. If you press \u201cBook this parcel\u201d under a price, the two areas, weight and speed are held until the booking form opens, for that tab only. The last five tracking numbers you looked up are kept, each with the status it had then, so you can open them again; \u201cClear\u201d on the tracking page removes them. Riders you mark with a star are remembered as ids only. The installable app also caches its own files so it opens offline.' },
  { heading: 'What it does not use', body: 'There are no advertising or analytics cookies.' },
  { heading: 'Third parties', body: 'The map requests tiles from OpenStreetMap, which receives your IP address as any website you visit does. A rider who taps the directions button on a job opens that one address in Google Maps.' },
  { heading: 'Clearing it', body: 'Signing out removes the session, your starred riders and the looked-up tracking numbers. Your browser’s site settings clear everything else.' },
]
export const STANDARDS: Doc = [
  { heading: 'Respect', body: 'Abuse, threats, harassment and discrimination are not tolerated from senders, receivers or riders.' },
  { heading: 'Safety', body: 'No riding under the influence, no overloading, and traffic rules come before delivery time.' },
  { heading: 'Honesty', body: 'Declare contents and weight truthfully. Never mark a parcel delivered when it is not.' },
  { heading: 'Privacy', body: 'Numbers and addresses are for the delivery only. Do not save, share or message them afterwards.' },
  { heading: 'Consequences', body: 'Reports are reviewed, and accounts that break these rules can be removed.' },
]
