const { formatEth } = require("../utils/output");
const { formatRpcError } = require("../rpc");

async function fetchBalance({ connection, publicKey, rpcUrl }) {
  try {
    const lamports = await connection.getBalance(publicKey, "confirmed");
    const eth = formatEth(lamports);
    const zeroBalance = lamports === 0;

    return {
      ok: true,
      lamports,
      eth,
      zeroBalance,
      summary: zeroBalance
        ? "No native ETH detected on Eclipse; this may block transactions."
        : `Detected ${eth} Eclipse ETH.`,
    };
  } catch (error) {
    return {
      ok: false,
      error: "Could not fetch native ETH balance on Eclipse.",
      code: "BALANCE_FETCH_FAILED",
      hint: formatRpcError(error),
      rpc: rpcUrl,
    };
  }
}

module.exports = {
  fetchBalance,
};
