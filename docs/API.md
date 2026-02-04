# API Reference

## HCSLogger Class

### Constructor

```javascript
const logger = new HCSLogger();
```

Creates a new instance of the HCS logger. No parameters required.

---

### Methods

#### `initialize(accountId, privateKey)`

Initializes the logger and creates an HCS topic if one doesn't exist.

**Parameters:**
- `accountId` (string) - Your Hedera account ID (format: `0.0.XXXXX`)
- `privateKey` (string) - Your ECDSA private key (hex string)

**Returns:** `Promise<string>` - The topic ID

**Example:**
```javascript
await logger.initialize('0.0.12345', 'your-private-key');
```

**Note:** Safe to call multiple times - will use existing topic if already initialized.

---

#### `logAction(tool, parameters, result, reasoning)`

Logs an agent action (tool execution, command, etc.)

**Parameters:**
- `tool` (string) - Name of the tool/action executed
- `parameters` (object) - Parameters passed to the tool (will be sanitized)
- `result` (string) - Outcome: `'success'`, `'failure'`, `'pending'`, etc.
- `reasoning` (string, optional) - Why this action was taken

**Returns:** `Promise<Object>` - Receipt with `sequenceNumber`, `transactionId`, `consensusTimestamp`, `hash`

**Example:**
```javascript
const receipt = await logger.logAction(
  'send_email',
  { to: 'user@example.com', subject: 'Hello' },
  'success',
  'User requested newsletter subscription'
);

console.log(receipt.sequenceNumber);  // 42
console.log(receipt.hash);            // '5f8df8c0...'
```

---

#### `logTransaction(txType, txId, details, reasoning)`

Logs a financial transaction or blockchain operation.

**Parameters:**
- `txType` (string) - Type of transaction (e.g., `'HBAR_TRANSFER'`, `'TOKEN_MINT'`)
- `txId` (string) - Transaction ID from the blockchain
- `details` (string) - Human-readable transaction details
- `reasoning` (string, optional) - Authorization rationale

**Returns:** `Promise<Object>` - Receipt object

**Example:**
```javascript
await logger.logTransaction(
  'HBAR_TRANSFER',
  '0.0.12345@1234567890.123456',
  '100 HBAR to vendor for invoice #9876',
  'Approved by spending policy v2.1'
);
```

---

#### `logDecision(decision, reasoning, confidence)`

Logs an AI decision or policy enforcement action.

**Parameters:**
- `decision` (string) - The decision made (e.g., `'APPROVE_PAYMENT'`, `'REJECT_REQUEST'`)
- `reasoning` (string) - Why this decision was made
- `confidence` (number, optional) - Confidence score between 0 and 1

**Returns:** `Promise<Object>` - Receipt object

**Example:**
```javascript
await logger.logDecision(
  'APPROVE_PAYMENT',
  'Amount within daily limit, vendor verified, invoice valid',
  0.95
);
```

---

#### `getTopicId()`

Returns the current HCS topic ID.

**Returns:** `string` - Topic ID (format: `0.0.XXXXX`)

**Example:**
```javascript
const topicId = logger.getTopicId();
console.log(`View at: https://hashscan.io/mainnet/topic/${topicId}`);
```

---

#### `getState()`

Returns the current logger state.

**Returns:** `Object` with:
- `topicId` (string) - HCS topic ID
- `lastHash` (string) - SHA-256 hash of last attestation
- `sequenceNumber` (number) - Current sequence number
- `initialized` (boolean) - Whether logger is initialized

**Example:**
```javascript
const state = logger.getState();
console.log(`Logged ${state.sequenceNumber} actions to topic ${state.topicId}`);
```

---

#### `close()`

Closes the Hedera client connection.

**Returns:** `void`

**Example:**
```javascript
logger.close();
```

**Note:** Always call this when done to properly clean up resources.

---

## Attestation Schemas

### AGENT_INITIALIZATION

Logged automatically when logger is first initialized.

```json
{
  "version": "1.0",
  "type": "AGENT_INITIALIZATION",
  "agentId": "your-agent-id",
  "agentName": "Your Agent",
  "platform": "OpenClaw",
  "timestamp": 1234567890000,
  "metadata": {
    "version": "openclaw-2026.2.1",
    "operatingAccount": "0.0.12345"
  }
}
```

---

### OPENCLAW_ACTION

Logged via `logAction()`.

```json
{
  "version": "1.0",
  "type": "OPENCLAW_ACTION",
  "agentId": "your-agent-id",
  "sessionKey": "main",
  "action": {
    "tool": "send_email",
    "parameters": {
      "to": "user@example.com",
      "subject": "Hello"
    },
    "result": "success"
  },
  "reasoning": "User requested newsletter",
  "timestamp": 1234567890000,
  "previousHash": "abc123..."
}
```

---

### AGENT_TRANSACTION

Logged via `logTransaction()`.

```json
{
  "version": "1.0",
  "type": "AGENT_TRANSACTION",
  "agentId": "your-agent-id",
  "transactionType": "HBAR_TRANSFER",
  "transactionId": "0.0.12345@1234567890.123456",
  "details": "100 HBAR to vendor",
  "reasoning": "Approved by policy",
  "timestamp": 1234567890000,
  "previousHash": "abc123..."
}
```

---

### AI_DECISION

Logged via `logDecision()`.

```json
{
  "version": "1.0",
  "type": "AI_DECISION",
  "agentId": "your-agent-id",
  "decision": "APPROVE_PAYMENT",
  "reasoning": "Amount within limit",
  "confidence": 0.95,
  "timestamp": 1234567890000,
  "previousHash": "abc123..."
}
```

---

## Hash Chaining

Each attestation (except the first) includes `previousHash`:

```javascript
currentHash = SHA256(JSON.stringify(previousAttestation))
```

This creates a tamper-evident chain. If any message is modified, subsequent hashes won't match.

**Verification:**
```javascript
const messages = await fetchAllMessages(topicId);

for (let i = 1; i < messages.length; i++) {
  const expectedHash = sha256(messages[i - 1]);
  if (messages[i].previousHash !== expectedHash) {
    console.error('⚠️ Chain broken at sequence', i);
  }
}
```

---

## Error Handling

All methods return `null` on error (and log to console). Check return values:

```javascript
const receipt = await logger.logAction(...);

if (!receipt) {
  console.error('Failed to log action');
  // Handle error
}
```

**Common errors:**
- `"account is not signed in"` - Client not properly initialized
- `"insufficient transaction fee"` - Not enough HBAR in account
- `"invalid signature"` - Private key doesn't match account

---

## CLI Tool

The `cli/hcs-log` helper provides command-line access:

### Commands

```bash
# Log an action
hcs-log action <tool> <result> [reasoning]

# Log a transaction
hcs-log tx <type> <txId> <details>

# Log a decision
hcs-log decision <decision> <reasoning>

# Show status
hcs-log status

# View recent logs
hcs-log view
```

### Examples

```bash
# Log a successful database query
hcs-log action database_query success "User requested export"

# Log a payment
hcs-log tx HBAR_TRANSFER 0.0.12345@1234567890 "100 HBAR to vendor"

# Log a decision
hcs-log decision APPROVE_PAYMENT "Within policy limits"

# Check current state
hcs-log status

# View last 10 logs
hcs-log view
```

---

## Querying the Audit Trail

### Via Mirror Node API

```bash
# Get all messages
curl "https://mainnet-public.mirrornode.hedera.com/api/v1/topics/0.0.XXXXX/messages"

# Get latest 10 messages
curl "https://mainnet-public.mirrornode.hedera.com/api/v1/topics/0.0.XXXXX/messages?limit=10&order=desc"

# Get messages after sequence number
curl "https://mainnet-public.mirrornode.hedera.com/api/v1/topics/0.0.XXXXX/messages?sequencenumber=gt:100"
```

### Via JavaScript

```javascript
const response = await fetch(
  `https://mainnet-public.mirrornode.hedera.com/api/v1/topics/${topicId}/messages`
);
const data = await response.json();

data.messages.forEach(msg => {
  const decoded = Buffer.from(msg.message, 'base64').toString();
  const attestation = JSON.parse(decoded);
  console.log(attestation);
});
```

---

## Advanced Usage

### Custom Agent ID

```javascript
// Edit hcs-logger.js line 136
agentId: 'my-custom-agent-id'
```

### Custom State File Location

```javascript
// Edit hcs-logger.js line 13
const STATE_FILE = '/custom/path/hcs-state.json';
```

### Testnet Instead of Mainnet

```javascript
// Edit hcs-logger.js line 62
this.client = Client.forTestnet();
```

---

## Support

- **Issues:** https://github.com/[username]/hcs-agent-logger/issues
- **Questions:** DM [@TExplorer59](https://x.com/TExplorer59)
- **Hedera Docs:** https://docs.hedera.com
