#!/usr/bin/env node
/**
 * Basic HCS Logger Usage Example
 * 
 * Demonstrates:
 * - Initializing the logger
 * - Logging an action
 * - Viewing the state
 */

const { HCSLogger } = require('../src/hcs-logger.js');

async function main() {
  console.log('🚀 HCS Logger Basic Example\n');
  
  // Initialize logger
  const logger = new HCSLogger();
  
  // Replace with your credentials
  const accountId = process.env.HEDERA_ACCOUNT_ID || '0.0.YOUR_ACCOUNT';
  const privateKey = process.env.HEDERA_PRIVATE_KEY || 'your-private-key';
  
  try {
    // Step 1: Initialize (creates topic if needed)
    console.log('Step 1: Initializing...');
    await logger.initialize(accountId, privateKey);
    console.log(`✅ Topic: ${logger.getTopicId()}\n`);
    
    // Step 2: Log an action
    console.log('Step 2: Logging an action...');
    const receipt = await logger.logAction(
      'example_tool',
      { param1: 'value1', param2: 'value2' },
      'success',
      'This is a test action for demonstration'
    );
    
    if (receipt) {
      console.log(`✅ Action logged`);
      console.log(`   Sequence: ${receipt.sequenceNumber}`);
      console.log(`   Hash: ${receipt.hash}\n`);
    }
    
    // Step 3: View state
    console.log('Step 3: Current state:');
    const state = logger.getState();
    console.log(`   Topic ID: ${state.topicId}`);
    console.log(`   Sequence: ${state.sequenceNumber}`);
    console.log(`   Last Hash: ${state.lastHash}\n`);
    
    // Step 4: View on HashScan
    console.log('🔗 View your audit trail:');
    console.log(`   https://hashscan.io/mainnet/topic/${state.topicId}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    logger.close();
  }
}

main();
