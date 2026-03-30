const { formatRpcError } = require("../rpc");
const { isLikelyTxSignature } = require("../utils/validate");

async function fetchTxStatus({ connection, signature, rpcUrl }) {
  if (!signature) {
    return {
      ok: false,
      error: "Missing required --signature <txSignature>.",
      code: "MISSING_SIGNATURE",
      hint: "Provide a transaction signature to inspect.",
    };
  }

  if (!isLikelyTxSignature(signature)) {
    return {
      ok: false,
      error: "Invalid transaction signature.",
      code: "INVALID_SIGNATURE",
      hint: "Check the base58 transaction signature and try again.",
      signature,
    };
  }

  try {
    const response = await connection.getSignatureStatuses([signature], {
      searchTransactionHistory: true,
    });
    const status = response && response.value ? response.value[0] : null;
    return {
      ok: true,
      signature,
      found: Boolean(status),
      state: mapTxState(status),
      confirmationStatus: status ? status.confirmationStatus || null : null,
      slot: status ? status.slot : null,
      err: status ? status.err : null,
    };
  } catch (error) {
    return {
      ok: false,
      error: "Could not fetch transaction status from Eclipse RPC.",
      code: "TX_STATUS_FAILED",
      hint: formatRpcError(error),
      rpc: rpcUrl,
      signature,
    };
  }
}

function mapTxState(status) {
  if (!status) {
    return "unavailable";
  }

  if (status.err) {
    return "failed";
  }

  if (status.confirmationStatus === "confirmed" || status.confirmationStatus === "finalized") {
    return "confirmed";
  }

  return "found";
}

module.exports = {
  fetchTxStatus,
};
