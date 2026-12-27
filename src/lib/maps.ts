/** Turn-by-turn directions to an address, opened in Google Maps only when tapped. */
export const directionsUrl = (address: string, area: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${address}, ${area}, Chennai`)}`
