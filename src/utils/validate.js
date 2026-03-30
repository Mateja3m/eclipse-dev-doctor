function isBase58Like(value) {
  return typeof value === "string" && /^[1-9A-HJ-NP-Za-km-z]+$/.test(value);
}

function isLikelyTxSignature(value) {
  return isBase58Like(value) && value.length >= 80 && value.length <= 100;
}

module.exports = {
  isBase58Like,
  isLikelyTxSignature,
};
