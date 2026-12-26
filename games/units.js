// The only place distances turn into text, so every screen agrees with itself.
const MILE = 1609.344,
  FOOT = 0.3048;
const MILES_IN = ['US', 'GB', 'LR', 'MM']; // countries that think in miles
const usesMiles = country => MILES_IN.includes(country);
exports.usesMiles = usesMiles;
// Kilometers? What these countries use, if they agree.
const metricIn = (countries = []) => {
  const [first, ...others] = [...new Set(countries.map(x => !usesMiles(x)))];
  return others.length ? undefined : first;
};
// viewer: a player, or 'tv', which does what its own setting says or else what the host gets.
// Somebody who hasn't chosen ('auto') gets one unit too, from the first of these that tells us.
exports.isMetric = (c, viewer) => {
  const { tvUnits } = c.settings,
    p = viewer !== 'tv' ? viewer : ['metric', 'imperial'].includes(tvUnits) ? { prefs: { units: tvUnits } } : c.host,
    { prefs = {}, place, guess, region } = p || {};
  if (prefs.units === 'metric' || prefs.units === 'imperial') return prefs.units === 'metric';
  return (
    metricIn(prefs.from) ??
    (c.geo.data ? !!c.geo.data.metric : undefined) ?? // where we're playing
    metricIn(place) ?? // the host says they're from there
    metricIn([guess || region].filter(Boolean)) ??
    false
  );
};
exports.distance = (c, viewer, meters) => {
  if (exports.isMetric(c, viewer))
    return meters < 950 ? Math.round(meters / 10) * 10 + ' m' : (meters / 1000).toFixed(1) + ' km';
  return meters < 160 ? Math.round(meters / FOOT / 10) * 10 + ' ft' : (meters / MILE).toFixed(1) + ' mi';
};
// A round-number distance for a button, from a whole number of miles.
exports.radius = (c, viewer, miles) =>
  exports.isMetric(c, viewer) ? Math.round((miles * MILE) / 1000) + ' km' : miles + ' mi';
