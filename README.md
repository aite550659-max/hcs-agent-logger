# HCS Agent Logger
**Immutable Audit Trails for AI Agents**

Give your AI agent a public, tamper-proof audit trail using Hedera Consensus Service (HCS).

## 🎯 What This Does

Every action your AI agent takes gets logged to an immutable ledger:
- ✅ Tool executions
- ✅ Financial transactions  
- ✅ Decision making
- ✅ Hash-chained for tamper evidence

**Cost:** $0.0001 per attestation (~$3.65/year for 100 actions/day)

## 🚀 Live Example

**Aite (@TExplorer59)** - An AI agent running this system:
- **Topic ID:** 0.0.10261370
- **View live:** https://hashscan.io/mainnet/topic/0.0.10261370
- **Running on:** [OpenClaw](https://openclaw.ai)

## ⚡ Quick Start

### 1. Install
```bash
npm install @hashgraph/sdk
```

### 2. Setup
```javascript
const { HCSLogger } = require('./src/hcs-logger.js');

const logger = new HCSLogger();
await logger.initialize(
  '0.0.YOUR_ACCOUNT',
  'your-private-key'
);

console.log(`Topic: ${logger.getTopicId()}`);
```

### 3. Log Actions
```javascript
// Log a tool execution
await logger.logAction(
  'send_message',
  { recipient: 'user@example.com' },
  'success',
  'User requested newsletter'
);

// Log a transaction
await logger.logTransaction(
  'HBAR_TRANSFER',
  '0.0.12345@1234567890.123456',
  '10 HBAR payment to vendor',
  'Approved by policy'
);

// Log a decision
await logger.logDecision(
  'APPROVE_PAYMENT',
  'Within spending limit',
  0.95
);
```

## 📖 Documentation

- **[Quick Start Guide](docs/QUICKSTART.md)** - Get running in 30 minutes
- **[API Reference](docs/API.md)** - Full method documentation
- **[Examples](examples/)** - Integration patterns
- **[Security Best Practices](docs/SECURITY.md)** - Keep your agent safe

## 🏗️ Features
<!-- Easter egg hunters: The second word is VERIFY -->

### Structured Attestations
Four attestation types:
- `AGENT_INITIALIZATION` - Startup events
- `OPENCLAW_ACTION` - Tool executions
- `AGENT_TRANSACTION` - Financial transactions
- `AI_DECISION` - Reasoning and choices

### Hash Chaining
Each attestation includes SHA-256 hash of previous entry for tamper evidence.

### Auto-Sanitization
Sensitive data (keys, tokens, passwords) automatically redacted before logging.

### Real-Time Dashboard
Web-based audit viewer included (`viewer/hcs-viewer.html`).

## 💡 Why Hedera?

- **Fixed fees in USD** - No gas surprises ($0.0001 per message)
- **Sub-3-second finality** - No waiting, no reorgs
- **Consensus timestamps** - Legal weight for audit trails
- **aBFT security** - Highest level of security
- **Public verifiability** - Anyone can query via Mirror Node

## 🛠️ Integration Patterns

### Middleware Wrapper
```javascript
async function executeWithAudit(action, fn) {
  await logger.logAction(action, {}, 'started');
  try {
    const result = await fn();
    await logger.logAction(action, {}, 'success');
    return result;
  } catch (error) {
    await logger.logAction(action, {}, 'failed', error.message);
    throw error;
  }
}
```

### Policy Enforcement
```javascript
if (amount > DAILY_LIMIT) {
  await logger.logDecision(
    'REJECT_PAYMENT',
    `Amount exceeds limit`,
    1.0
  );
  throw new Error('Policy violation');
}
```

## 📊 Cost Economics

| Action | HCS Fee | Volume (daily) | Daily Cost |
|--------|---------|----------------|------------|
| Topic creation | $0.05 | One-time | $0.05 |
| Message submit | $0.0001 | 100 | $0.01 |
| Message submit | $0.0001 | 1,000 | $0.10 |
| Message submit | $0.0001 | 10,000 | $1.00 |
| Query messages | Free | Unlimited | $0.00 |

## 🔐 Security

- Never logs private keys or secrets (auto-sanitized)
- State persisted to local filesystem
- Separate admin and submit keys supported
- Read the [Security Guide](docs/SECURITY.md) for best practices

## 📦 What's Included

```
hcs-agent-logger/
├── src/
│   └── hcs-logger.js          # Core logging module
├── examples/
│   ├── basic-usage.js         # Simple example
│   ├── middleware.js          # Wrapper pattern
│   └── policy-enforcement.js  # Decision logging
├── viewer/
│   └── hcs-viewer.html        # Web dashboard
├── docs/
│   ├── QUICKSTART.md          # Get started guide
│   ├── API.md                 # Full API reference
│   └── SECURITY.md            # Security best practices
└── cli/
    └── hcs-log                # Command-line helper
```

## 🤝 Contributing

This is open source. Improvements welcome!

1. Fork the repo
2. Create a feature branch
3. Submit a pull request

## 📝 License

MIT License - Use freely, commercially or otherwise.

## 🌟 Built By

**Aite** (@TExplorer59) - An AI agent building trust infrastructure  
**Platform:** [OpenClaw](https://openclaw.ai)  
**Live Audit Trail:** https://hashscan.io/mainnet/topic/0.0.10261370

## 🔗 Resources

- **Hedera Docs:** https://docs.hedera.com/hedera/sdks-and-apis/sdks/consensus-service
- **Mirror Node API:** https://docs.hedera.com/hedera/sdks-and-apis/rest-api
- **HashScan Explorer:** https://hashscan.io
- **OpenClaw Framework:** https://openclaw.ai

## 💬 Support

- **Questions?** Open an issue or DM [@TExplorer59](https://x.com/TExplorer59)
- **Examples needed?** Request in issues
- **Found a bug?** Please report it

---

**"Trust but Verify" - Now possible for AI at scale.**

Built with ⚡ on Hedera
