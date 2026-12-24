function stringify(obj) {
  if (!obj || typeof obj !== 'object') return '';
  return Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(String(obj[k])))
    .join('&');
}
function parse(str) {
  const out = {};
  if (!str) return out;
  String(str).replace(/^\?/, '').split('&').filter(Boolean).forEach((pair) => {
    const [k, v = ''] = pair.split('=');
    if (k) out[decodeURIComponent(k)] = decodeURIComponent(v);
  });
  return out;
}
module.exports = { stringify, parse };
module.exports.default = { stringify, parse };