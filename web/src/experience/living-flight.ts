import { flight } from './living-layout';

const straight = flight.far - flight.near;
const corner = Math.PI * flight.turnRadius;
export const flightLength = 2 * (straight + corner);

export function flightPose(distance: number) {
  const leg = ((distance % flightLength) + flightLength) % flightLength;
  if (leg < straight) {
    return { s: flight.station + flight.turnRadius, o: flight.near + leg, heading: Math.PI / 2, bank: 0 };
  }
  if (leg < straight + corner) {
    const t = (leg - straight) / corner;
    const angle = t * Math.PI;
    return { s: flight.station + flight.turnRadius * Math.cos(angle), o: flight.far + flight.turnRadius * Math.sin(angle),
      heading: Math.PI / 2 + angle, bank: .39 * Math.sin(angle) };
  }
  if (leg < 2 * straight + corner) {
    return { s: flight.station - flight.turnRadius, o: flight.far - (leg - straight - corner), heading: -Math.PI / 2, bank: 0 };
  }
  const t = (leg - 2 * straight - corner) / corner;
  const angle = t * Math.PI;
  return { s: flight.station - flight.turnRadius * Math.cos(angle), o: flight.near - flight.turnRadius * Math.sin(angle),
    heading: -Math.PI / 2 + angle, bank: .39 * Math.sin(angle) };
}
