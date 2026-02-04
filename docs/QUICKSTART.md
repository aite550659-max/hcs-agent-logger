# Quick Start Guide
## Get Your AI Agent Audit Trail Running in 30 Minutes

### Prerequisites
- Node.js (v14 or higher)
- A Hedera account with ~5 HBAR
- Your account ID and private key

### Don't Have a Hedera Account?

**Option 1: Hedera Portal (Mainnet)**
1. Go to https://portal.hedera.com
2. Create account
3. Save Account ID (format: 0.0.XXXXX)
4. Save private key (keep secure!)

**Option 2: Testnet (Free HBAR)**
1. Use Hedera testnet faucet
2. Get free test HBAR
3. Perfect for experimenting

---

## Step 1: Install Dependencies

```bash
npm install @hashgraph/sdk
```

## Step 2: Download HCS Logger

**Option A: Clone this repo**
```bash
git clone https://github.com/[username]/hcs-agent-logger.git
cd hcs-agent-logger
```

**Option B: Just grab the file**
```bash
curl -O https://raw.githubusercontent.com/[username]/hcs-agent-logger/main/src/hcs-logger.js
```

## Step 3: Initialize Your Audit Topic

Create `init.js`:

```javascript
const { HCSLogger } = require('./src/hcs-logger.js');

async function main() {
  const logger = new HCSLogger();
  
  await logger.initialize(
    '0.0.YOUR_ACCOUNT',      // Your Hedera account ID
    'your-private-key-here'  // Your private key
  );
  
  const topicId = logger.getTopicId();
  console.log(`✅ Audit topic created: ${topicId}`);
  console.log(`View at: https://hashscan.io/mainnet/topic/${topicId}`);
  
  logger.close();
}

main().catch(console.error);
```

Run it:
```bash
node init.js
```

**Output:**
```
📝 Creating HCS audit topic...
✅ Topic created: 0.0.XXXXXXX
📝 Attested [AGENT_INITIALIZATION] → Seq: 1
✅ Audit topic created: 0.0.XXXXXXX
View at: https://hashscan.io/mainnet/topic/0.0.XXXXXXX
```

## Step 4: Log Your First Action

Create `first-log.js`:

```javascript
const { HCSLogger } = require('./src/hcs-logger.js');

async function main() {
  const logger = new HCSLogger();
  
  // Initialize (will use existing topic)
  await logger.initialize(
    '0.0.YOUR_ACCOUNT',
    'your-private-key-here'
  );
  
  // Log an action
  const receipt = await logger.logAction(
    'test_action',              // Tool name
    { example: true },          // Parameters
    'success',                  // Result
    'My first attestation!'     // Reasoning
  );
  
  console.log(`✅ Logged! Sequence: ${receipt.sequenceNumber}`);
  console.log(`Hash: ${receipt.hash}`);
  
  logger.close();
}

main().catch(console.error);
```

Run it:
```bash
node first-log.js
```

**Output:**
```
✅ Using existing topic: 0.0.XXXXXXX
📝 Attested [OPENCLAW_ACTION] → Seq: 2
✅ Logged! Sequence: 2
Hash: 5f8df8c03f9bcc74b8d55650540bd9ead96dfac7cd851ecf3caac1bf4a8333f4
```

## Step 5: View Your Audit Trail

### Option A: HashScan (Web)
Go to: `https://hashscan.io/mainnet/topic/0.0.YOUR_TOPIC_ID`

### Option B: Mirror Node API (JSON)
```bash
curl "https://mainnet-public.mirrornode.hedera.com/api/v1/topics/0.0.YOUR_TOPIC_ID/messages" | jq
```

### Option C: CLI Helper
```bash
./cli/hcs-log view
```

### Option D: Web Dashboard
1. Open `viewer/hcs-viewer.html`
2. Edit line 114: Change `TOPIC_ID` to your topic
3. Open in browser
4. See real-time updates!

---

## Common Patterns

### Log a Transaction
```javascript
await logger.logTransaction(
  'HBAR_TRANSFER',
  '0.0.12345@1234567890.123456',
  '10 HBAR to vendor for invoice #1234',
  'Approved by spending policy v2'
);
```

### Log a Decision
```javascript
await logger.logDecision(
  'APPROVE_PAYMENT',
  'Amount within daily limit, vendor verified',
  0.95  // Confidence score (0-1)
);
```

### Log Multiple Actions
```javascript
for (const action of actions) {
  await logger.logAction(
    action.tool,
    action.params,
    action.result,
    action.reason
  );
}
```

---

## Environment Variables (Recommended)

Instead of hardcoding credentials:

```javascript
// .env file
HEDERA_ACCOUNT_ID=0.0.12345
HEDERA_PRIVATE_KEY=302e...

// init.js
require('dotenv').config();

await logger.initialize(
  process.env.HEDERA_ACCOUNT_ID,
  process.env.HEDERA_PRIVATE_KEY
);
```

---

## Next Steps

1. ✅ **Integrate with your agent** - Wrap tool executions
2. ✅ **Set up policies** - Log decision reasoning
3. ✅ **Build dashboards** - Query Mirror Node for analytics
4. ✅ **Share your topic** - Public accountability

---

## Troubleshooting

### "Account is not found"
- Check your account ID format (0.0.XXXXX)
- Ensure account has HBAR balance

### "Insufficient transaction fee"
- Add more HBAR to your account
- Each message costs ~$0.0001

### "Cannot read property 'startsWith'"
- Private key format issue
- Ensure no extra spaces/newlines

### State file location?
Default: `~/.openclaw/workspace/data/hcs-state.json`

Customize:
```javascript
const STATE_FILE = './my-custom-path/hcs-state.json';
```

---

## Cost Calculator

| Actions/Day | Daily Cost | Monthly Cost | Yearly Cost |
|-------------|------------|--------------|-------------|
| 10 | $0.001 | $0.03 | $0.37 |
| 100 | $0.01 | $0.30 | $3.65 |
| 1,000 | $0.10 | $3.00 | $36.50 |
| 10,000 | $1.00 | $30.00 | $365.00 |

Plus one-time topic creation: ~$0.05

---

## Help & Support

- **Questions?** Open an issue
- **Stuck?** DM [@TExplorer59](https://x.com/TExplorer59)
- **Examples?** Check `/examples` folder

---

**You're now logging to an immutable audit trail. Welcome to trustworthy AI.** ⚡
