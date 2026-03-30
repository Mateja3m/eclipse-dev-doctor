# Smoke Test Report

Date: 2026-03-30
Environment: local machine
Target network: Eclipse mainnet
RPC preset: `https://mainnetbeta-rpc.eclipse.xyz`

## Summary

The CLI was tested locally against the real Eclipse mainnet RPC.

Confirmed working:

- dependency install
- CLI help output
- RPC connectivity check
- RPC latency measurement
- latest slot retrieval
- public key validation
- native ETH balance lookup on Eclipse
- onboarding `check` command
- JSON output mode
- invalid input handling

Observed but not ideal:

- the provided transaction example returned `unavailable`
- an obviously bad transaction signature (`badSig`) was rejected by the RPC layer instead of being fully blocked by local validation

## Commands Run

### Install

```bash
npm i
```

Result:

- install succeeded
- no vulnerabilities reported

### Help

```bash
node bin/eclipse-doctor.js --help
```

Result:

- help output rendered correctly
- network presets were shown
- Eclipse ETH wording was correct

### RPC Check

```bash
node bin/eclipse-doctor.js rpc --network mainnet
```

Observed result:

- status: pass
- latest slot: `146277915`
- response time: `288ms`
- rate limit note shown for public mainnet RPC

### Balance Check

```bash
node bin/eclipse-doctor.js balance --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB
```

Observed result:

- address validated successfully
- native ETH on Eclipse: `0.000012083 ETH`
- balance detected

### Onboarding Check

```bash
node bin/eclipse-doctor.js check --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB
```

Observed result:

- status: pass
- RPC reachable
- latency: `187ms` and `223ms` on repeated runs
- latest slot advanced across runs
- wallet validation passed
- native ETH balance detected

### JSON Mode

Commands run:

```bash
node bin/eclipse-doctor.js rpc --network mainnet --json
node bin/eclipse-doctor.js balance --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB --json
node bin/eclipse-doctor.js check --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB --json
node bin/eclipse-doctor.js tx --network mainnet --signature 5EuvJj8HtUWksRqQcQ2D4Bg1V443YNhtVFwLa9EqsbDZ51jo9URB33gi7Uxu9Pq2eTjGqWQW9hWKJXxx7ca3tBYV --json
```

Observed result:

- all commands returned structured JSON
- `rpc`, `balance`, and `check` returned `ok: true`
- `tx` returned `ok: true` with `state: "unavailable"`

### Invalid Input Checks

Commands run:

```bash
node bin/eclipse-doctor.js check --network mainnet --address badKey
node bin/eclipse-doctor.js rpc --rpc
node bin/eclipse-doctor.js tx --network mainnet --signature badSig
```

Observed result:

- invalid public key was handled cleanly
- missing `--rpc` value was handled cleanly
- invalid tx signature resulted in RPC error `WrongSize`

## Interpretation

This PoC is operational for its main purpose:

- Eclipse RPC diagnostics work
- Eclipse balance lookup works
- onboarding checks work
- JSON mode works
- basic failure handling works

The transaction command is partially demonstrated:

- command path works
- JSON shape works
- unavailable transaction handling works

But this smoke test did not prove a successful `confirmed` transaction lookup with the chosen example signature.

## Follow-up Note

If desired, a small improvement remains:

- strengthen local transaction signature validation so obviously wrong signatures fail before making the RPC call
