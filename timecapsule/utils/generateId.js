const { customAlphabet } = require("nanoid");

// Uppercase + digits, no ambiguous chars (0/O, 1/I) for readability when typed manually
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const nanoid = customAlphabet(alphabet, 10);

/**
 * Generates a capsule ID like "TC-7K9X2M4QRT"
 */
function generateCapsuleId() {
  return `TC-${nanoid()}`;
}

module.exports = generateCapsuleId;
