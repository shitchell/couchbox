// The only place distances turn into text, so every screen agrees with itself.
const MILE = 1609.344,
  FOOT = 0.3048;
// viewer: a player, or 'tv'. 'auto' goes by the place being played.
exports.isMetric = (c, viewer) => {
  let units = viewer === 'tv' ? c.settings.tvUnits : viewer.prefs.units;
  if (units === 'host') units = c.host ? c.host.prefs.units : 'auto';
  return units === 'auto' ? !!(c.geo.data && c.geo.data.metric) : units === 'metric';
};
exports.distance = (c, viewer, meters) => {
  if (exports.isMetric(c, viewer))
    return meters < 950 ? Math.round(meters / 10) * 10 + ' m' : (meters / 1000).toFixed(1) + ' km';
  return meters < 160 ? Math.round(meters / FOOT / 10) * 10 + ' ft' : (meters / MILE).toFixed(1) + ' mi';
};
// A round-number distance for a button, from a whole number of miles. Both units while we don't know which to use.
exports.radius = (c, viewer, miles) => {
  const km = Math.round((miles * MILE) / 1000) + ' km',
    mi = miles + ' mi';
  if (viewer.prefs.units === 'auto' && !c.geo.data) return mi + ' / ' + km;
  return exports.isMetric(c, viewer) ? km : mi;
};
