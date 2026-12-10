// At zero angle the loop normal points along the original (left-to-right) field.
// Flux is in units of BA, emf and current in their respective 1× peak units.
export function sampleGenerator(angle, signedSpeed, closed = true, polarity = 1) {
  const flux = polarity * Math.cos(angle);
  const emf = polarity * signedSpeed * Math.sin(angle);
  return { flux, emf, current: closed ? emf : 0 };
}

// I dt is proportional to the drop in magnetic flux. Integrating in angle
// keeps drift continuous across 360°, at reversals and at uneven frame rates.
export function currentTravel(previousAngle, angle, closed = true, polarity = 1) {
  return closed ? 1.12 * polarity * (Math.cos(previousAngle) - Math.cos(angle)) : 0;
}
