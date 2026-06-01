/**
 * Consistent API response helpers.
 * Every response follows the shape: { success, data, error }
 */

function success(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data, error: null });
}

function error(res, message, statusCode = 400) {
  return res.status(statusCode).json({ success: false, data: null, error: message });
}

module.exports = { success, error };
