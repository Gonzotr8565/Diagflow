const assert = require('node:assert/strict');
const { normalize } = require('../public/vin-barcode');
assert.equal(normalize('I5GAET13MX52244723'), '5GAET13MX52244723');
assert.equal(normalize('5GAET13MX52244723'), '5GAET13MX52244723');
assert.equal(normalize('*5GAET13MX52244723*'), '5GAET13MX52244723');
assert.equal(normalize('12345'), null);
assert.equal(normalize('I5GAETI3MX52244723'), null);
assert.equal(normalize('OTHER5GAET13MX52244723'), null);
console.log('VIN barcode validation passed.');
