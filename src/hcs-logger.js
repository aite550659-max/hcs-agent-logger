#!/usr/bin/env node
/**
 * HCS Logger for OpenClaw/Aite
 * Attests AI agent actions to Hedera Consensus Service
 * "Trust but Verify"
 */

const { 
  Client, 
  TopicCreateTransaction,
  TopicMessageSubmitTransaction,
  AccountId, 
  PrivateKey,
  TopicId
} = require("@hashgraph/sdk");
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join(process.env.HOME, '.openclaw/workspace/data/hcs-state.json');

// Load or initialize state
function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Failed to load HCS state:', e.message);
  }
  
  return {
    topicId: null,
    lastHash: null,
    sequenceNumber: 0,
    initialized: false
  };
}

function saveState(state) {
  const dir = path.dirname(STATE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function sha256(data) {
  return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

class HCSLogger {
  constructor() {
    this.state = loadState();
    this.client = null;
    this.initialized = false;
  }

  async initialize(accountId, privateKey) {
    try {
      const myAccountId = AccountId.fromString(accountId);
      const myPrivateKey = PrivateKey.fromStringECDSA(privateKey);
      
      this.client = Client.forMainnet();
      this.client.setOperator(myAccountId, myPrivateKey);
      
      // If no topic exists, create one
      if (!this.state.topicId) {
        console.log('📝 Creating HCS audit topic...');
        const topicTx = new TopicCreateTransaction()
          .setTopicMemo('OpenClaw Audit Trail: Aite')
          .setAdminKey(myPrivateKey)
          .setSubmitKey(myPrivateKey)
          .setMaxTransactionFee(5); // 5 HBAR max
        
        const topicResponse = await topicTx.execute(this.client);
        const topicReceipt = await topicResponse.getReceipt(this.client);
        
        this.state.topicId = topicReceipt.topicId.toString();
        this.state.initialized = true;
        
        console.log(`✅ Topic created: ${this.state.topicId}`);
        
        // Log initialization event
        await this.logInitialization();
        
        saveState(this.state);
      } else {
        console.log(`✅ Using existing topic: ${this.state.topicId}`);
      }
      
      this.initialized = true;
      return this.state.topicId;
      
    } catch (error) {
      console.error('❌ Failed to initialize HCS logger:', error.message);
      throw error;
    }
  }

  async logInitialization() {
    const attestation = {
      version: '1.0',
      type: 'AGENT_INITIALIZATION',
      agentId: 'aite-main',
      agentName: 'Aite',
      platform: 'OpenClaw',
      timestamp: Date.now(),
      metadata: {
        version: 'openclaw-2026.2.1',
        operatingAccount: this.client.operatorAccountId.toString()
      }
    };
    
    await this._submitAttestation(attestation);
  }

  async logAction(tool, parameters, result, reasoning = null) {
    if (!this.initialized) {
      console.warn('⚠️ HCS logger not initialized');
      return null;
    }

    const attestation = {
      version: '1.0',
      type: 'OPENCLAW_ACTION',
      agentId: 'aite-main',
      sessionKey: process.env.OPENCLAW_SESSION || 'main',
      action: {
        tool,
        parameters: this._sanitizeParameters(parameters),
        result
      },
      reasoning,
      timestamp: Date.now(),
      previousHash: this.state.lastHash
    };

    return await this._submitAttestation(attestation);
  }

  async logTransaction(txType, txId, details, reasoning = null) {
    if (!this.initialized) {
      console.warn('⚠️ HCS logger not initialized');
      return null;
    }

    const attestation = {
      version: '1.0',
      type: 'AGENT_TRANSACTION',
      agentId: 'aite-main',
      transactionType: txType,
      transactionId: txId,
      details,
      reasoning,
      timestamp: Date.now(),
      previousHash: this.state.lastHash
    };

    return await this._submitAttestation(attestation);
  }

  async logDecision(decision, reasoning, confidence = null) {
    if (!this.initialized) {
      console.warn('⚠️ HCS logger not initialized');
      return null;
    }

    const attestation = {
      version: '1.0',
      type: 'AI_DECISION',
      agentId: 'aite-main',
      decision,
      reasoning,
      confidence,
      timestamp: Date.now(),
      previousHash: this.state.lastHash
    };

    return await this._submitAttestation(attestation);
  }

  async _submitAttestation(attestation) {
    try {
      const message = JSON.stringify(attestation);
      const messageHash = sha256(attestation);
      
      const tx = new TopicMessageSubmitTransaction()
        .setTopicId(TopicId.fromString(this.state.topicId))
        .setMessage(message)
        .setMaxTransactionFee(1); // 1 HBAR max

      const response = await tx.execute(this.client);
      const receipt = await response.getReceipt(this.client);

      // Update state
      this.state.lastHash = messageHash;
      this.state.sequenceNumber = receipt.topicSequenceNumber.toNumber();
      saveState(this.state);

      console.log(`📝 Attested [${attestation.type}] → Seq: ${this.state.sequenceNumber}`);

      return {
        sequenceNumber: this.state.sequenceNumber,
        transactionId: response.transactionId.toString(),
        consensusTimestamp: receipt.consensusTimestamp,
        hash: messageHash
      };

    } catch (error) {
      console.error('❌ Failed to submit attestation:', error.message);
      return null;
    }
  }

  _sanitizeParameters(params) {
    // Remove sensitive data from parameters before logging
    const sanitized = { ...params };
    
    const sensitiveKeys = [
      'password', 'privateKey', 'secret', 'token', 'apiKey', 
      'accessToken', 'refreshToken', 'sessionId'
    ];
    
    for (const key of Object.keys(sanitized)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
        sanitized[key] = '[REDACTED]';
      }
    }
    
    return sanitized;
  }

  getTopicId() {
    return this.state.topicId;
  }

  getState() {
    return { ...this.state };
  }

  close() {
    if (this.client) {
      this.client.close();
    }
  }
}

// CLI usage
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  async function main() {
    // Get private key from 1Password via environment or direct
    const privateKey = process.env.HEDERA_PRIVATE_KEY || 
                       '3032a3575998dedf0f11ef1d7224fb4b52bc0225486b3a34e4e0c9226df948e5';
    const accountId = process.env.HEDERA_ACCOUNT_ID || '0.0.10255397';

    const logger = new HCSLogger();
    
    try {
      if (command === 'init') {
        await logger.initialize(accountId, privateKey);
        console.log(`\n✨ HCS Logger initialized`);
        console.log(`Topic ID: ${logger.getTopicId()}`);
        console.log(`View at: https://hashscan.io/mainnet/topic/${logger.getTopicId()}`);
        
      } else if (command === 'log-action') {
        await logger.initialize(accountId, privateKey);
        const tool = args[1] || 'test_tool';
        const result = args[2] || 'success';
        
        const receipt = await logger.logAction(
          tool,
          { test: true },
          result,
          'CLI test invocation'
        );
        
        console.log('\n✨ Action logged');
        console.log(`Sequence: ${receipt.sequenceNumber}`);
        console.log(`Hash: ${receipt.hash}`);
        
      } else if (command === 'status') {
        const state = logger.getState();
        console.log('\n📊 HCS Logger Status');
        console.log(`Topic ID: ${state.topicId || 'Not initialized'}`);
        console.log(`Sequence: ${state.sequenceNumber}`);
        console.log(`Last Hash: ${state.lastHash || 'None'}`);
        console.log(`View: https://hashscan.io/mainnet/topic/${state.topicId}`);
        
      } else {
        console.log('Usage:');
        console.log('  node hcs-logger.js init              - Initialize HCS topic');
        console.log('  node hcs-logger.js log-action        - Log a test action');
        console.log('  node hcs-logger.js status            - Show current status');
      }
      
    } finally {
      logger.close();
    }
  }

  main().catch(console.error);
}

module.exports = { HCSLogger, sha256 };
