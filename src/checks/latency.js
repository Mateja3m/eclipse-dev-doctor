function getLatencyStatus(durationMs) {
  if (durationMs <= 400) {
    return "pass";
  }

  if (durationMs <= 1200) {
    return "warn";
  }

  return "fail";
}

module.exports = {
  getLatencyStatus,
};
