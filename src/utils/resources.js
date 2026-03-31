const { DOCS } = require("../config");

function createAddressExplorerResource(address, network) {
  if (!address) {
    return null;
  }

  return {
    type: "explorer",
    label: "Address Explorer",
    url: buildExplorerUrl("address", address, network),
  };
}

function createTxExplorerResource(signature, network) {
  if (!signature) {
    return null;
  }

  return {
    type: "explorer",
    label: "Transaction Explorer",
    url: buildExplorerUrl("tx", signature, network),
  };
}

function createDepositGuidanceResources() {
  return [
    {
      type: "docs",
      label: "Eclipse Deposit Guidance",
      url: DOCS.depositGuidance,
    },
  ];
}

function buildExplorerUrl(kind, value, network) {
  const cluster = network && network !== "custom" ? `?cluster=${network}` : "";
  return `https://eclipsescan.xyz/${kind}/${value}${cluster}`;
}

function compactResources(resources) {
  return resources.filter(Boolean);
}

module.exports = {
  compactResources,
  createAddressExplorerResource,
  createDepositGuidanceResources,
  createTxExplorerResource,
};
