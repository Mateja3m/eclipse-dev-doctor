# Eclipse dev doctor

Small Node.js CLI for Eclipse onboarding diagnostics.

It checks:
- Eclipse RPC connectivity
- RPC latency
- wallet public key validity
- native ETH balance on Eclipse
- optional transaction status
- explorer jump-links for easier debugging
- zero-balance deposit guidance links

It is Eclipse-specific:
- uses Eclipse RPC presets
- uses Solana-style RPC via `@solana/web3.js`
- reports native balance as ETH on Eclipse with 9 decimals

It is not:
- a generic Solana tool
- a multi-chain framework
- a full transaction debugger
- a bridge or deposit automation tool

## Install

```bash
npm install
```

## Run

```bash
node bin/eclipse-doctor.js --help
```

Optional:

```bash
npm link
eclipse-doctor --help
```

## Networks

- `mainnet` -> `https://mainnetbeta-rpc.eclipse.xyz`
- `testnet` -> `https://testnet.dev2.eclipsenetwork.xyz`
- `devnet2` -> `https://staging-rpc.dev2.eclipsenetwork.xyz`

If both are provided, `--rpc` overrides `--network`.

## Test Data

You can use your own Eclipse mainnet address, or use this public example from EclipseScan:

```text
GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB
```

Alternative public example:

```text
8xDpwdACUazgdwR8WZQ1CaguxRYfqqnXNs9Ejc1qWyYi
```

You can also use your own transaction signature, or use this public example:

```text
5EuvJj8HtUWksRqQcQ2D4Bg1V443YNhtVFwLa9EqsbDZ51jo9URB33gi7Uxu9Pq2eTjGqWQW9hWKJXxx7ca3tBYV
```

Public example links:

These links point to public Eclipse explorer pages for the example addresses and transaction shown above. You can use them to verify the examples manually or replace them with newer ones if needed.

- [Address 1](https://eclipsescan.xyz/address/GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB?cluster=mainnet)
- [Address 2](https://eclipsescan.xyz/address/8xDpwdACUazgdwR8WZQ1CaguxRYfqqnXNs9Ejc1qWyYi)
- [Transaction](https://eclipsescan.xyz/tx/5EuvJj8HtUWksRqQcQ2D4Bg1V443YNhtVFwLa9EqsbDZ51jo9URB33gi7Uxu9Pq2eTjGqWQW9hWKJXxx7ca3tBYV)

## Step-by-Step Testing

1. Check that the CLI starts:

```bash
node bin/eclipse-doctor.js --help
```

Expected:
- help text is shown
- network presets are listed

2. Test Eclipse mainnet RPC:

```bash
node bin/eclipse-doctor.js rpc --network mainnet
```

Expected:
- RPC is reachable
- latest slot is shown
- response time is shown

3. Test native ETH balance on Eclipse:

```bash
node bin/eclipse-doctor.js balance --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB
```

Expected:
- address is valid
- native ETH balance is shown
- if balance is zero, deposit guidance is shown

4. Test full onboarding check:

```bash
node bin/eclipse-doctor.js check --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB
```

Expected:
- `[NETWORK]`, `[RPC]`, `[WALLET]`, `[BALANCE]`
- `[RESOURCES]` with explorer links when available
- onboarding summary is shown

5. Test transaction lookup:

```bash
node bin/eclipse-doctor.js tx --network mainnet --signature 5EuvJj8HtUWksRqQcQ2D4Bg1V443YNhtVFwLa9EqsbDZ51jo9URB33gi7Uxu9Pq2eTjGqWQW9hWKJXxx7ca3tBYV
```

Expected:
- tx status is shown
- status may be `confirmed`, `failed`, `found`, or `unavailable`
- explorer link is shown

6. Test JSON output:

```bash
node bin/eclipse-doctor.js rpc --network mainnet --json
node bin/eclipse-doctor.js balance --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB --json
node bin/eclipse-doctor.js check --network mainnet --address GNb567tgrP7rFp5uVdPtyq7xKR1WsZdTGf8MTa6VLpoB --json
node bin/eclipse-doctor.js tx --network mainnet --signature 5EuvJj8HtUWksRqQcQ2D4Bg1V443YNhtVFwLa9EqsbDZ51jo9URB33gi7Uxu9Pq2eTjGqWQW9hWKJXxx7ca3tBYV --json
```

Expected:
- valid JSON output
- `ok: true` on successful commands

7. Test invalid input handling:

```bash
node bin/eclipse-doctor.js check --network mainnet --address badKey
node bin/eclipse-doctor.js rpc --rpc
node bin/eclipse-doctor.js tx --network mainnet --signature badSig
```

Expected:
- clear error output
- no crash

## Main Commands

RPC:

```bash
node bin/eclipse-doctor.js rpc --network mainnet
node bin/eclipse-doctor.js rpc --rpc https://mainnetbeta-rpc.eclipse.xyz
```

Balance:

```bash
node bin/eclipse-doctor.js balance --network mainnet --address <publicKey>
node bin/eclipse-doctor.js balance --rpc <url> --address <publicKey>
```

Check:

```bash
node bin/eclipse-doctor.js check --network mainnet --address <publicKey>
node bin/eclipse-doctor.js check --rpc <url> --address <publicKey>
```

Transaction:

```bash
node bin/eclipse-doctor.js tx --network mainnet --signature <txSignature>
node bin/eclipse-doctor.js tx --rpc <url> --signature <txSignature>
```

## Notes

- Eclipse uses native ETH with 9 decimals in this tool
- RPC access is Solana-style
- public mainnet RPCs may be rate-limited
- `check`, `balance`, and `tx` include explorer jump-links when available
- zero-balance results include Eclipse-specific deposit guidance

## Limitations

- PoC-sized CLI
- no retries or multi-endpoint failover
- no deep transaction debugging
- no instruction decoding
- no fee estimation or simulation
