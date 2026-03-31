const { createConnection } = require("./rpc");
const { resolveNetwork, NETWORKS, DOCS } = require("./config");
const { fetchRpcHealth } = require("./checks/rpc-health");
const { validateWalletAddress } = require("./checks/wallet");
const { fetchBalance } = require("./checks/balance");
const { fetchTxStatus } = require("./checks/tx-status");
const { createSection, printResult, summarizeStatuses } = require("./utils/output");
const {
  compactResources,
  createAddressExplorerResource,
  createDepositGuidanceResources,
  createTxExplorerResource,
} = require("./utils/resources");

async function main() {
  const parsed = parseArgs(process.argv.slice(2));

  if (parsed.help || !parsed.command) {
    printHelp();
    process.exit(parsed.help ? 0 : 1);
  }

  let result;
  if (parsed.parseError) {
    result = createFailureResult({
      command: parsed.command,
      ...parsed.parseError,
    });
  } else {
    switch (parsed.command) {
      case "check":
        result = await runCheck(parsed.flags);
        break;
      case "rpc":
        result = await runRpc(parsed.flags);
        break;
      case "balance":
        result = await runBalance(parsed.flags);
        break;
      case "tx":
        result = await runTx(parsed.flags);
        break;
      default:
        result = createFailureResult({
          command: parsed.command,
          error: `Unknown command: ${parsed.command}.`,
          code: "UNKNOWN_COMMAND",
          hint: "Use --help to see supported commands.",
        });
    }
  }

  printResult(result, Boolean(parsed.flags.json));
  process.exit(result.ok ? 0 : 1);
}

function parseArgs(argv) {
  const flags = {};
  let command = null;
  let help = false;
  let parseError = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (!command && !arg.startsWith("-")) {
      command = arg;
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }

    if (arg === "--json") {
      flags.json = true;
      continue;
    }

    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[index + 1];
      if (!next || next.startsWith("--")) {
        parseError = {
          error: `Missing value for --${key}.`,
          code: "MISSING_FLAG_VALUE",
          hint: `Provide a value for --${key}.`,
        };
        break;
      }

      flags[key] = next;
      index += 1;
    }
  }

  return { command, flags, help, parseError };
}

function printHelp() {
  process.stdout.write(`eclipse-doctor

Eclipse-specific onboarding diagnostics CLI.

Usage:
  eclipse-doctor check --network <mainnet|testnet|devnet2> --address <publicKey> [--json]
  eclipse-doctor check --rpc <url> --address <publicKey> [--json]
  eclipse-doctor rpc --network <mainnet|testnet|devnet2> [--json]
  eclipse-doctor rpc --rpc <url> [--json]
  eclipse-doctor balance --network <mainnet|testnet|devnet2> --address <publicKey> [--json]
  eclipse-doctor balance --rpc <url> --address <publicKey> [--json]
  eclipse-doctor tx --network <mainnet|testnet|devnet2> --signature <txSignature> [--json]
  eclipse-doctor tx --rpc <url> --signature <txSignature> [--json]

Network presets:
  mainnet  ${NETWORKS.mainnet}
  testnet  ${NETWORKS.testnet}
  devnet2  ${NETWORKS.devnet2}

Notes:
  --rpc overrides --network when both are provided.
  Native balance is reported as Eclipse ETH with 9 decimals.
`);
}

async function runCheck(flags) {
  const network = resolveNetwork(flags);
  if (!network.ok) {
    return createFailureResult({ command: "check", ...network });
  }

  const wallet = validateWalletAddress(flags.address);
  if (!wallet.ok) {
    return createFailureResult({
      command: "check",
      rpc: network.rpc,
      network: network.network,
      ...wallet,
    });
  }

  const connection = createConnection(network.rpc);
  const rpcHealth = await fetchRpcHealth({
    connection,
    rpcUrl: network.rpc,
    isPublicMainnet: network.isPublicMainnet,
  });

  if (!rpcHealth.ok) {
    return createFailureResult({
      command: "check",
      network: network.network,
      ...rpcHealth,
    });
  }

  const balance = await fetchBalance({
    connection,
    publicKey: wallet.publicKey,
    rpcUrl: network.rpc,
  });

  if (!balance.ok) {
    return createFailureResult({
      command: "check",
      network: network.network,
      address: wallet.address,
      ...balance,
    });
  }

  const statuses = [
    "pass",
    rpcHealth.latencyStatus,
    "pass",
    balance.zeroBalance ? "warn" : "pass",
  ];

  const summaryStatus = summarizeStatuses(statuses);
  const resources = compactResources([
    createAddressExplorerResource(wallet.address, network.network),
    ...(balance.zeroBalance ? createDepositGuidanceResources() : []),
  ]);

  return {
    ok: true,
    command: "check",
    status: summaryStatus,
    summary:
      summaryStatus === "pass"
        ? "Eclipse onboarding checks passed."
        : summaryStatus === "warn"
          ? "Eclipse onboarding checks completed with warnings."
          : "Eclipse onboarding checks failed.",
    network: network.network,
    rpc: network.rpc,
    address: wallet.address,
    resources,
    checks: {
      rpcConnectivity: { status: "pass" },
      latency: { status: rpcHealth.latencyStatus, responseTimeMs: rpcHealth.responseTimeMs },
      wallet: { status: "pass" },
      balance: {
        status: balance.zeroBalance ? "warn" : "pass",
        lamports: balance.lamports,
        eclipseEth: balance.eth,
      },
    },
    sections: [
      createSection("NETWORK", [
        `Target: ${network.network}`,
        `RPC source: ${network.source}`,
      ]),
      createSection("RPC", [
        `Connectivity: reachable`,
        `Latency: ${rpcHealth.responseTimeMs}ms`,
        `Latest slot: ${rpcHealth.slot}`,
        rpcHealth.rateLimitNote ? `${rpcHealth.rateLimitNote}` : null,
      ]),
      createSection("WALLET", [
        `Address: ${wallet.address}`,
        `Public key validation: valid`,
      ]),
      createSection("BALANCE", [
        `Native ETH on Eclipse: ${balance.eth} ETH`,
        balance.zeroBalance
          ? `No native ETH detected on Eclipse; this may block transactions.`
          : `Native ETH detected on Eclipse.`,
        balance.zeroBalance
          ? `You may need to fund this account via an Eclipse-supported deposit or bridge flow.`
          : null,
        balance.zeroBalance
          ? `Deposit guidance: ${DOCS.depositGuidance}`
          : null,
      ]),
      createSection("RESOURCES", resources.map(formatResourceLine)),
    ],
  };
}

async function runRpc(flags) {
  const network = resolveNetwork(flags);
  if (!network.ok) {
    return createFailureResult({ command: "rpc", ...network });
  }

  const connection = createConnection(network.rpc);
  const rpcHealth = await fetchRpcHealth({
    connection,
    rpcUrl: network.rpc,
    isPublicMainnet: network.isPublicMainnet,
  });

  if (!rpcHealth.ok) {
    return createFailureResult({
      command: "rpc",
      network: network.network,
      ...rpcHealth,
    });
  }

  return {
    ok: true,
    command: "rpc",
    status: rpcHealth.latencyStatus === "fail" ? "warn" : "pass",
    summary:
      rpcHealth.latencyStatus === "fail"
        ? "Eclipse RPC responded, but latency is high."
        : "Eclipse RPC is reachable.",
    network: network.network,
    rpc: network.rpc,
    slot: rpcHealth.slot,
    responseTimeMs: rpcHealth.responseTimeMs,
    rateLimitNote: rpcHealth.rateLimitNote,
    sections: [
      createSection("NETWORK", [
        `Target: ${network.network}`,
        `RPC source: ${network.source}`,
      ]),
      createSection("RPC", [
        `Endpoint: ${network.rpc}`,
        `Latest slot: ${rpcHealth.slot}`,
        `Response time: ${rpcHealth.responseTimeMs}ms`,
        rpcHealth.rateLimitNote ? `${rpcHealth.rateLimitNote}` : null,
      ]),
    ],
  };
}

async function runBalance(flags) {
  const network = resolveNetwork(flags);
  if (!network.ok) {
    return createFailureResult({ command: "balance", ...network });
  }

  const wallet = validateWalletAddress(flags.address);
  if (!wallet.ok) {
    return createFailureResult({
      command: "balance",
      rpc: network.rpc,
      network: network.network,
      ...wallet,
    });
  }

  const connection = createConnection(network.rpc);
  const balance = await fetchBalance({
    connection,
    publicKey: wallet.publicKey,
    rpcUrl: network.rpc,
  });

  if (!balance.ok) {
    return createFailureResult({
      command: "balance",
      network: network.network,
      address: wallet.address,
      ...balance,
    });
  }

  const resources = compactResources([
    createAddressExplorerResource(wallet.address, network.network),
    ...(balance.zeroBalance ? createDepositGuidanceResources() : []),
  ]);

  return {
    ok: true,
    command: "balance",
    status: balance.zeroBalance ? "warn" : "pass",
    summary: balance.zeroBalance
      ? "Native ETH balance is zero on Eclipse."
      : "Native ETH balance fetched successfully.",
    network: network.network,
    rpc: network.rpc,
    address: wallet.address,
    resources,
    lamports: balance.lamports,
    eclipseEth: balance.eth,
    zeroBalance: balance.zeroBalance,
    sections: [
      createSection("NETWORK", [
        `Target: ${network.network}`,
      ]),
      createSection("WALLET", [
        `Address: ${wallet.address}`,
        `Public key validation: valid`,
      ]),
      createSection("BALANCE", [
        `Native ETH on Eclipse: ${balance.eth} ETH`,
        balance.zeroBalance
          ? `No native ETH detected on Eclipse; this may block transactions.`
          : `Native ETH detected on Eclipse.`,
        balance.zeroBalance
          ? `You may need to fund this account via an Eclipse-supported deposit or bridge flow.`
          : null,
        balance.zeroBalance
          ? `Deposit guidance: ${DOCS.depositGuidance}`
          : null,
      ]),
      createSection("RESOURCES", resources.map(formatResourceLine)),
    ],
  };
}

async function runTx(flags) {
  const network = resolveNetwork(flags);
  if (!network.ok) {
    return createFailureResult({ command: "tx", ...network });
  }

  const connection = createConnection(network.rpc);
  const tx = await fetchTxStatus({
    connection,
    signature: flags.signature,
    rpcUrl: network.rpc,
  });

  if (!tx.ok) {
    return createFailureResult({
      command: "tx",
      network: network.network,
      ...tx,
    });
  }

  const txStatus =
    tx.state === "failed" ? "fail" : tx.state === "confirmed" ? "pass" : "warn";
  const resources = compactResources([
    createTxExplorerResource(tx.signature, network.network),
  ]);

  return {
    ok: true,
    command: "tx",
    status: txStatus,
    summary: `Transaction status on Eclipse: ${tx.state}.`,
    network: network.network,
    rpc: network.rpc,
    signature: tx.signature,
    found: tx.found,
    state: tx.state,
    confirmationStatus: tx.confirmationStatus,
    slot: tx.slot,
    error: tx.err,
    resources,
    sections: [
      createSection("NETWORK", [
        `Target: ${network.network}`,
      ]),
      createSection("TX", [
        `Signature: ${tx.signature}`,
        `Status: ${tx.state}`,
        tx.confirmationStatus ? `Confirmation: ${tx.confirmationStatus}` : null,
        tx.slot ? `Slot: ${tx.slot}` : null,
        tx.err ? `Error: ${JSON.stringify(tx.err)}` : null,
      ]),
      createSection("RESOURCES", resources.map(formatResourceLine)),
    ],
  };
}

function createFailureResult(details) {
  const target = details.network || "custom";
  return {
    ok: false,
    command: details.command,
    status: "fail",
    summary: details.error,
    error: details.error,
    code: details.code || "COMMAND_FAILED",
    hint: details.hint || null,
    network: details.network || null,
    rpc: details.rpc || null,
    address: details.address || null,
    signature: details.signature || null,
    sections: [
      createSection("NETWORK", [
        `Target: ${target}`,
        details.rpc ? `RPC: ${details.rpc}` : null,
      ]),
      createSection(sectionForFailure(details), [
        `${details.error}`,
        details.hint ? `${details.hint}` : null,
        details.actionable ? `${details.actionable}` : null,
      ]),
    ],
  };
}

function sectionForFailure(details) {
  if (details.code === "MISSING_ADDRESS" || details.code === "INVALID_ADDRESS") {
    return "WALLET";
  }

  if (details.code === "MISSING_SIGNATURE" || details.code === "INVALID_SIGNATURE") {
    return "TX";
  }

  if (details.command === "balance") {
    return "BALANCE";
  }

  if (details.command === "tx") {
    return "TX";
  }

  if (details.command === "check" || details.command === "rpc") {
    return "RPC";
  }

  return "ERROR";
}

function formatResourceLine(resource) {
  return `${resource.label}: ${resource.url}`;
}

module.exports = {
  main,
};
