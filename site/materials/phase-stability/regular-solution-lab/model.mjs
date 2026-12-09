export const R = 8.314;
export const omega = 16000;
export const temperatures = [700, 1150];

export function homogeneousEnergy(x, temperature) {
  const entropy = x === 0 || x === 1 ? 0 : x * Math.log(x) + (1 - x) * Math.log1p(-x);
  return R * temperature * entropy + omega * x * (1 - x);
}

export function phaseBounds(temperature) {
  if (!temperatures.includes(temperature)) throw new RangeError("Choose 700 K or 1150 K.");
  const curvatureRatio = 2 * R * temperature / omega;
  if (curvatureRatio >= 1) return null;

  const spinodalLeft = (1 - Math.sqrt(1 - curvatureRatio)) / 2;
  const derivative = x => R * temperature * Math.log(x / (1 - x)) + omega * (1 - 2 * x);
  // The derivative is strictly increasing before the left spinodal.
  let lower = 0;
  let upper = spinodalLeft;
  for (let step = 0; step < 52; step += 1) {
    const center = (lower + upper) / 2;
    if (derivative(center) > 0) upper = center;
    else lower = center;
  }
  const alpha = (lower + upper) / 2;
  return { alpha, beta: 1 - alpha, spinodalLeft, spinodalRight: 1 - spinodalLeft };
}

export function equilibrate(x, temperature, bounds = phaseBounds(temperature)) {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new RangeError("Composition must be between zero and one.");
  const homogeneous = homogeneousEnergy(x, temperature);
  if (!bounds || x <= bounds.alpha || x >= bounds.beta) {
    return { state: "single", homogeneousStability: "stable", homogeneous, equilibrium: homogeneous, fractionAlpha: null, fractionBeta: null };
  }
  const fractionBeta = (x - bounds.alpha) / (bounds.beta - bounds.alpha);
  const fractionAlpha = 1 - fractionBeta;
  const equilibrium = fractionAlpha * homogeneousEnergy(bounds.alpha, temperature)
    + fractionBeta * homogeneousEnergy(bounds.beta, temperature);
  let homogeneousStability = "metastable";
  if (x > bounds.spinodalLeft && x < bounds.spinodalRight) homogeneousStability = "unstable";
  else if (x === bounds.spinodalLeft || x === bounds.spinodalRight) homogeneousStability = "spinodal";
  return { state: "two", homogeneousStability, homogeneous, equilibrium, fractionAlpha, fractionBeta };
}
