// Brezplacen Apple racun ne podpira push obvestil, zato to pravico odstranimo.
// Potrditev prijave v aplikaciji (pasica) deluje tudi brez nje.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
