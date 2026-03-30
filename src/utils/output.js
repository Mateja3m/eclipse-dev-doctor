const LAMPORTS_PER_ETH = 1_000_000_000;

function formatEth(lamports) {
  return (lamports / LAMPORTS_PER_ETH).toFixed(9);
}

function createSection(title, lines) {
  return {
    title,
    lines: lines.filter(Boolean),
  };
}

function summarizeStatuses(items) {
  if (items.some((item) => item === "fail")) {
    return "fail";
  }

  if (items.some((item) => item === "warn")) {
    return "warn";
  }

  return "pass";
}

function renderHuman(result) {
  const output = [];

  output.push(`${result.summary}`);

  for (const section of result.sections || []) {
    output.push("");
    output.push(`[${section.title}]`);
    for (const line of section.lines) {
      output.push(line);
    }
  }

  process.stdout.write(`${output.join("\n")}\n`);
}

function printResult(result, jsonMode) {
  if (jsonMode) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    renderHuman(result);
  }
}

module.exports = {
  createSection,
  formatEth,
  printResult,
  summarizeStatuses,
};
