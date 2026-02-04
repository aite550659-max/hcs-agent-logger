#!/usr/bin/env node
/**
 * Middleware Pattern Example
 * 
 * Demonstrates wrapping function calls with automatic audit logging
 */

const { HCSLogger } = require('../src/hcs-logger.js');

// Initialize logger globally
const logger = new HCSLogger();
let initialized = false;

/**
 * Wrapper function that logs before and after execution
 */
async function executeWithAudit(actionName, params, fn) {
  // Ensure logger is initialized
  if (!initialized) {
    await logger.initialize(
      process.env.HEDERA_ACCOUNT_ID || '0.0.YOUR_ACCOUNT',
      process.env.HEDERA_PRIVATE_KEY || 'your-private-key'
    );
    initialized = true;
  }
  
  // Log start
  await logger.logAction(actionName, params, 'started', 'Execution initiated');
  
  try {
    // Execute the actual function
    const result = await fn();
    
    // Log success
    await logger.logAction(actionName, params, 'success', 'Execution completed successfully');
    
    return result;
  } catch (error) {
    // Log failure
    await logger.logAction(
      actionName,
      params,
      'failed',
      `Execution failed: ${error.message}`
    );
    
    throw error;
  }
}

// Example functions to wrap
async function sendEmail(to, subject) {
  console.log(`📧 Sending email to ${to}: ${subject}`);
  // Simulate async operation
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { sent: true, messageId: 'msg-12345' };
}

async function processPayment(amount, recipient) {
  console.log(`💰 Processing payment: ${amount} to ${recipient}`);
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simulate occasional failure
  if (amount > 1000) {
    throw new Error('Amount exceeds limit');
  }
  
  return { transactionId: 'tx-67890', status: 'completed' };
}

// Main execution
async function main() {
  console.log('🔧 Middleware Pattern Example\n');
  
  try {
    // Example 1: Successful email send
    console.log('Example 1: Send email (success)');
    await executeWithAudit(
      'send_email',
      { to: 'user@example.com', subject: 'Hello' },
      () => sendEmail('user@example.com', 'Hello')
    );
    console.log('✅ Email sent and logged\n');
    
    // Example 2: Successful payment
    console.log('Example 2: Process payment (success)');
    await executeWithAudit(
      'process_payment',
      { amount: 500, recipient: 'vendor' },
      () => processPayment(500, 'vendor')
    );
    console.log('✅ Payment processed and logged\n');
    
    // Example 3: Failed payment
    console.log('Example 3: Process payment (failure)');
    try {
      await executeWithAudit(
        'process_payment',
        { amount: 2000, recipient: 'vendor' },
        () => processPayment(2000, 'vendor')
      );
    } catch (error) {
      console.log('✅ Failure caught and logged\n');
    }
    
    // Show final state
    const state = logger.getState();
    console.log('📊 Final State:');
    console.log(`   Total logged actions: ${state.sequenceNumber}`);
    console.log(`   View: https://hashscan.io/mainnet/topic/${state.topicId}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    logger.close();
  }
}

main();
