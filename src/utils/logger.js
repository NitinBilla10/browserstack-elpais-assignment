class Logger {
    static info(message) {
        console.log(`[INFO] ${message}`);
    }
    static success(message) {
        console.log(`[SUCCESS] ${message}`);
    }
    static error(message) {
        console.error(`[ERROR] ${message}`);
    }
    static warning(message) {
        console.warn(`[WARNING] ${message}`);
    }
    static step(message) {
        console.log(`\n=== ${message} ===`);
    }
}

module.exports = Logger;
