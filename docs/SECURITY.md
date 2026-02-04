# Security Best Practices

## 🔐 Critical Rules

### 1. Never Commit Private Keys
**NEVER** commit private keys to version control.

❌ **Bad:**
```javascript
const privateKey = '302e020100300506032b657004220420...';
```

✅ **Good:**
```javascript
const privateKey = process.env.HEDERA_PRIVATE_KEY;
```

Use:
- Environment variables
- Secret management services (AWS Secrets Manager, HashiCorp Vault)
- Encrypted config files (with keys stored separately)

### 2. Sanitize Logged Data
The logger auto-sanitizes common sensitive fields, but you should validate:

```javascript
// These are automatically redacted:
- password
- privateKey
- secret
- token
- apiKey
- accessToken
- refreshToken
- sessionId
```

**Custom sensitive data:**
```javascript
// Sanitize before logging
const params = {
  userId: user.id,
  email: user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3'),  // user@example.com → us***@example.com
  creditCard: 'REDACTED'
};

await logger.logAction('process_payment', params, 'success');
```

### 3. Separate Keys for Different Purposes

**Admin Key** - Can update or delete topic
```javascript
const adminKey = PrivateKey.generate();
```

**Submit Key** - Can only submit messages
```javascript
const submitKey = PrivateKey.generate();

const tx = new TopicCreateTransaction()
  .setAdminKey(adminKey)
  .setSubmitKey(submitKey);  // Use this for logging
```

**Best practice:** Use submit key in production, keep admin key offline.

### 4. Validate Input Before Logging

```javascript
function validateAmount(amount) {
  if (typeof amount !== 'number' || amount < 0) {
    throw new Error('Invalid amount');
  }
  if (amount > MAX_AMOUNT) {
    throw new Error('Amount exceeds limit');
  }
  return true;
}

// Validate before logging
validateAmount(paymentAmount);
await logger.logTransaction(...);
```

### 5. Rate Limiting

HCS has no hard rate limits, but be reasonable:

```javascript
// Bad: Logging every keystroke
await logger.logAction('keypress', { key: 'a' }, 'success');

// Good: Logging significant actions
await logger.logAction('document_saved', { docId: '123' }, 'success');
```

**Recommended:**
- Log significant actions only
- Batch similar actions if needed
- Use appropriate log levels

### 6. State File Security

The state file (`hcs-state.json`) contains:
- Your topic ID
- Sequence numbers
- Recent hashes

**Protection:**
```bash
# Set restrictive permissions
chmod 600 hcs-state.json

# Or store in secure location
const STATE_FILE = '/secure/path/hcs-state.json';
```

### 7. Network Security

**Use HTTPS/TLS** when deploying:
```javascript
// Bad: HTTP endpoint
const endpoint = 'http://my-agent.com/api';

// Good: HTTPS
const endpoint = 'https://my-agent.com/api';
```

**Testnet vs Mainnet:**
- Use testnet for development
- Only use mainnet for production
- Never mix credentials

### 8. Access Control

**Who can read your audit trail?**
- HCS topics are public by default
- Anyone with your topic ID can read messages
- This is by design for accountability

**If you need privacy:**
1. Encrypt message content before submitting
2. Only share decryption key with authorized parties
3. Store plaintext separately (encrypted)

Example:
```javascript
const crypto = require('crypto');

function encryptMessage(message, key) {
  const cipher = crypto.createCipher('aes-256-cbc', key);
  let encrypted = cipher.update(JSON.stringify(message), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

const encrypted = encryptMessage(attestation, ENCRYPTION_KEY);
await submitToHCS(encrypted);
```

### 9. Audit the Auditor

Log changes to the logger itself:

```javascript
// When updating logger code
await logger.logAction(
  'logger_updated',
  { version: '2.0.0', changes: 'Added encryption' },
  'success',
  'Updated audit logger implementation'
);
```

### 10. Disaster Recovery

**Backup your topic ID:**
```javascript
// Store in multiple places
const backups = [
  process.env.HCS_TOPIC_ID,
  '/secure/backup/topic-id.txt',
  'Hardware security module'
];
```

**Topic ID is permanent:**
- Once created, topic ID never changes
- Messages can't be deleted (without deleting entire topic)
- Admin key can delete topic (all messages lost)

**Best practice:** Document your topic ID in a secure location.

## 🚨 Incident Response

### If Private Key is Compromised:

1. **Immediately:**
   - Stop using the compromised key
   - Generate new keys
   - Create new topic with new keys

2. **Assess damage:**
   - Review all messages submitted with old key
   - Check for unauthorized attestations

3. **Notify:**
   - Log the compromise to the new topic
   - Notify users/auditors
   - Document the incident

### If Incorrect Data Logged:

1. **Cannot delete** (immutability is the point)
2. **Log a correction:**
   ```javascript
   await logger.logAction(
     'correction',
     { 
       originalSeq: 123,
       error: 'Incorrect amount logged',
       correction: 'Actual amount was $50, not $500'
     },
     'success',
     'Correcting previous attestation'
   );
   ```

3. **Update dashboards** to show corrections

## ✅ Security Checklist

Before deploying:

- [ ] Private keys stored securely (env vars, secrets manager)
- [ ] `.gitignore` includes sensitive files
- [ ] Input validation on all logged data
- [ ] Sensitive data sanitized before logging
- [ ] Submit key (not admin key) used for logging
- [ ] State file has restrictive permissions
- [ ] HTTPS/TLS for network communication
- [ ] Rate limiting implemented
- [ ] Backup of topic ID stored securely
- [ ] Incident response plan documented
- [ ] Team trained on security practices

## 📚 Resources

- **Hedera Security:** https://docs.hedera.com/hedera/core-concepts/keys-and-signatures
- **HCS Best Practices:** https://docs.hedera.com/hedera/sdks-and-apis/sdks/consensus-service
- **OWASP Top 10:** https://owasp.org/www-project-top-ten/

---

**Security is everyone's responsibility. Log responsibly.** 🔐
