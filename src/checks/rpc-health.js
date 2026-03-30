const { getLatencyStatus } = require("./latency");
const { formatRpcError, measureRpcCall } = require("../rpc");

async function fetchRpcHealth({ connection, rpcUrl, isPublicMainnet }) {
  try {
    const latestSlot = await measureRpcCall(() => connection.getSlot("confirmed"));
    return {
      ok: true,
      slot: latestSlot.value,
      responseTimeMs: latestSlot.durationMs,
      latencyStatus: getLatencyStatus(latestSlot.durationMs),
      rateLimitNote: isPublicMainnet
        ? "Public Eclipse mainnet RPCs may be rate-limited."
        : null,
    };
  } catch (error) {
    return {
      ok: false,
      error: "Eclipse RPC is unreachable.",
      code: "RPC_UNREACHABLE",
      hint: formatRpcError(error),
      rpc: rpcUrl,
      actionable: "Check the RPC URL, network reachability, and any public RPC rate limits.",
    };
  }
}

module.exports = {
  fetchRpcHealth,
};
