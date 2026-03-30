const { Connection } = require("@solana/web3.js");

function createConnection(rpcUrl) {
  return new Connection(rpcUrl, "confirmed");
}

async function measureRpcCall(fn) {
  const startedAt = Date.now();
  const value = await fn();
  return {
    value,
    durationMs: Date.now() - startedAt,
  };
}

function formatRpcError(error) {
  if (!error) {
    return "Unknown RPC error.";
  }

  if (typeof error === "string") {
    return error;
  }

  if (error.message) {
    return error.message;
  }

  return "Unknown RPC error.";
}

module.exports = {
  createConnection,
  measureRpcCall,
  formatRpcError,
};
