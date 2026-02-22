function successRes(data, message = 'Success') {
  return { success: true, message, ...data };
}

function getPlanName(planId) {
  const names = { 1: 'Free', 2: 'Mobile', 3: 'Super', 4: 'Premium' };
  return names[planId] || 'Free';
}

function parseAllowedCountries(allowedCountries) {
  if (!allowedCountries) return null;
  return allowedCountries.split(',').map(c => c.trim());
}

function isContentAllowedInCountry(allowedCountries, userCountry) {
  if (!allowedCountries) return true;
  const list = parseAllowedCountries(allowedCountries);
  return list.length === 0 || list.includes(userCountry);
}

module.exports = {
  successRes,
  getPlanName,
  parseAllowedCountries,
  isContentAllowedInCountry,
};
