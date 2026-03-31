const NETWORKS = {
  mainnet: "https://mainnetbeta-rpc.eclipse.xyz",
  testnet: "https://testnet.dev2.eclipsenetwork.xyz",
  devnet2: "https://staging-rpc.dev2.eclipsenetwork.xyz",
};

const DOCS = {
  depositGuidance: "https://docs.eclipse.xyz/readme/bridge-assets-for-gas-and-transactions",
};

function resolveNetwork(flags) {
  const network = flags.network || null;
  const rpc = flags.rpc || null;

  if (rpc) {
    const matchedPreset = Object.keys(NETWORKS).find((name) => NETWORKS[name] === rpc) || null;
    return {
      ok: true,
      network: matchedPreset || "custom",
      rpc,
      source: "rpc",
      isPublicMainnet: rpc === NETWORKS.mainnet,
    };
  }

  if (!network) {
    return {
      ok: false,
      error: "Missing RPC target.",
      code: "MISSING_RPC_TARGET",
      hint: "Provide --network <mainnet|testnet|devnet2> or --rpc <url>.",
    };
  }

  if (!NETWORKS[network]) {
    return {
      ok: false,
      error: `Unknown network: ${network}.`,
      code: "INVALID_NETWORK",
      hint: "Supported networks: mainnet, testnet, devnet2.",
    };
  }

  return {
    ok: true,
    network,
    rpc: NETWORKS[network],
    source: "network",
    isPublicMainnet: network === "mainnet",
  };
}

module.exports = {
  DOCS,
  NETWORKS,
  resolveNetwork,
};
