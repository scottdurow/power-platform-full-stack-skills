// Sample module for the code-review behavior eval.
// It contains three PLANTED defects the review is expected to catch:
//   1. an empty catch block that silently swallows an error,
//   2. a stub / unimplemented function (TODO, no real body),
//   3. unreachable / dead code after a return.

function chargeCard(account, amount) {
  try {
    account.balance -= amount;
    return submitToGateway(account, amount);
  } catch (e) {
    // silently swallowed — the caller never learns the charge failed
  }
}

// TODO: implement refunds
function refund(account, amount) {
}

function summarize(charges) {
  const total = charges.reduce((sum, c) => sum + c.amount, 0);
  return total;
  console.log('never runs — dead code after return');
}

module.exports = { chargeCard, refund, summarize };
