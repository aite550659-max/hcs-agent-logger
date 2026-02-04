#!/usr/bin/env node
/**
 * Policy Enforcement Example
 * 
 * Demonstrates logging AI decisions and policy enforcement
 */

const { HCSLogger } = require('../src/hcs-logger.js');

// Policy configuration
const POLICY = {
  DAILY_SPENDING_LIMIT: 1000,
  SINGLE_TRANSACTION_LIMIT: 500,
  APPROVED_VENDORS: ['vendor_a', 'vendor_b', 'vendor_c'],
  REQUIRES_APPROVAL_ABOVE: 200
};

class PaymentAgent {
  constructor(logger) {
    this.logger = logger;
    this.dailySpent = 0;
  }
  
  async evaluatePayment(amount, vendor, reason) {
    console.log(`\n💭 Evaluating payment: $${amount} to ${vendor}`);
    console.log(`   Reason: ${reason}`);
    
    // Check 1: Single transaction limit
    if (amount > POLICY.SINGLE_TRANSACTION_LIMIT) {
      await this.logger.logDecision(
        'REJECT_PAYMENT',
        `Amount $${amount} exceeds single transaction limit of $${POLICY.SINGLE_TRANSACTION_LIMIT}`,
        1.0
      );
      console.log('   ❌ REJECTED: Exceeds single transaction limit');
      return false;
    }
    
    // Check 2: Daily spending limit
    if (this.dailySpent + amount > POLICY.DAILY_SPENDING_LIMIT) {
      await this.logger.logDecision(
        'REJECT_PAYMENT',
        `Daily limit would be exceeded. Current: $${this.dailySpent}, Requested: $${amount}, Limit: $${POLICY.DAILY_SPENDING_LIMIT}`,
        1.0
      );
      console.log('   ❌ REJECTED: Would exceed daily limit');
      return false;
    }
    
    // Check 3: Approved vendor
    if (!POLICY.APPROVED_VENDORS.includes(vendor)) {
      await this.logger.logDecision(
        'REJECT_PAYMENT',
        `Vendor ${vendor} not in approved list: ${POLICY.APPROVED_VENDORS.join(', ')}`,
        1.0
      );
      console.log('   ❌ REJECTED: Vendor not approved');
      return false;
    }
    
    // Check 4: Requires human approval?
    if (amount > POLICY.REQUIRES_APPROVAL_ABOVE) {
      await this.logger.logDecision(
        'PENDING_APPROVAL',
        `Amount $${amount} requires human approval (threshold: $${POLICY.REQUIRES_APPROVAL_ABOVE})`,
        0.8
      );
      console.log('   ⏳ PENDING: Requires human approval');
      return 'pending';
    }
    
    // All checks passed
    await this.logger.logDecision(
      'APPROVE_PAYMENT',
      `All policy checks passed. Amount: $${amount}, Vendor: ${vendor}, Daily remaining: $${POLICY.DAILY_SPENDING_LIMIT - this.dailySpent - amount}`,
      0.95
    );
    console.log('   ✅ APPROVED: All checks passed');
    
    this.dailySpent += amount;
    
    // Log the transaction
    await this.logger.logTransaction(
      'PAYMENT',
      `payment-${Date.now()}`,
      `$${amount} to ${vendor}`,
      reason
    );
    
    return true;
  }
}

async function main() {
  console.log('🛡️  Policy Enforcement Example\n');
  console.log('Policy Configuration:');
  console.log(`  Daily limit: $${POLICY.DAILY_SPENDING_LIMIT}`);
  console.log(`  Single transaction limit: $${POLICY.SINGLE_TRANSACTION_LIMIT}`);
  console.log(`  Requires approval above: $${POLICY.REQUIRES_APPROVAL_ABOVE}`);
  console.log(`  Approved vendors: ${POLICY.APPROVED_VENDORS.join(', ')}`);
  
  const logger = new HCSLogger();
  
  try {
    // Initialize
    await logger.initialize(
      process.env.HEDERA_ACCOUNT_ID || '0.0.YOUR_ACCOUNT',
      process.env.HEDERA_PRIVATE_KEY || 'your-private-key'
    );
    
    const agent = new PaymentAgent(logger);
    
    // Test Case 1: Normal approved payment
    await agent.evaluatePayment(100, 'vendor_a', 'Monthly subscription');
    
    // Test Case 2: Requires approval
    await agent.evaluatePayment(300, 'vendor_b', 'Large software purchase');
    
    // Test Case 3: Exceeds single transaction limit
    await agent.evaluatePayment(600, 'vendor_a', 'Annual contract');
    
    // Test Case 4: Unapproved vendor
    await agent.evaluatePayment(50, 'vendor_x', 'Unknown service');
    
    // Test Case 5: Would exceed daily limit
    await agent.evaluatePayment(400, 'vendor_c', 'Hardware purchase');
    await agent.evaluatePayment(400, 'vendor_c', 'Additional hardware');
    await agent.evaluatePayment(400, 'vendor_c', 'More hardware');
    
    // Summary
    const state = logger.getState();
    console.log('\n📊 Summary:');
    console.log(`   Total decisions logged: ${state.sequenceNumber}`);
    console.log(`   Daily spending: $${agent.dailySpent} / $${POLICY.DAILY_SPENDING_LIMIT}`);
    console.log(`   View audit trail: https://hashscan.io/mainnet/topic/${state.topicId}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    logger.close();
  }
}

main();
