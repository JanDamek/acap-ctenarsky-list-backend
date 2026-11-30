const TIME_ZONE = "Europe/Prague";

/** Current calendar date (YYYY-MM-DD) in the application time zone. */
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });

module.exports = { today };
