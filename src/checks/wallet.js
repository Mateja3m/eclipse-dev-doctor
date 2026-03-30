const { PublicKey } = require("@solana/web3.js");
const { isBase58Like } = require("../utils/validate");

function validateWalletAddress(address) {
  if (!address) {
    return {
      ok: false,
      error: "Missing required --address <publicKey>.",
      code: "MISSING_ADDRESS",
      hint: "Provide an Eclipse wallet public key.",
    };
  }

  if (!isBase58Like(address)) {
    return {
      ok: false,
      error: "Invalid public key.",
      code: "INVALID_ADDRESS",
      hint: "Check the base58 address and try again.",
      address,
    };
  }

  try {
    return {
      ok: true,
      publicKey: new PublicKey(address),
      address,
    };
  } catch (_error) {
    return {
      ok: false,
      error: "Invalid public key.",
      code: "INVALID_ADDRESS",
      hint: "Check the base58 address and try again.",
      address,
    };
  }
}

module.exports = {
  validateWalletAddress,
};
