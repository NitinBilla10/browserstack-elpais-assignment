const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

class DriverFactory {
    static async createDriver(environment = 'local') {
        if (environment === 'browserstack') {
            const bsConfig = {
                user: process.env.BROWSERSTACK_USERNAME,
                key: process.env.BROWSERSTACK_ACCESS_KEY,
                capabilities: [
                    { os: 'Windows', osVersion: '11', browserName: 'Chrome', browserVersion: 'latest' },
                    { os: 'Windows', osVersion: '11', browserName: 'Firefox', browserVersion: 'latest' },
                    { os: 'Windows', osVersion: '11', browserName: 'Edge', browserVersion: 'latest' },
                    { os: 'Windows', osVersion: '10', browserName: 'Chrome', browserVersion: 'latest' },
                    { osVersion: '13.0', deviceName: 'Samsung Galaxy S23', browserName: 'chrome', realMobile: 'true' }
                ]
            };

            const capabilities = {
                'bstack:options': {
                    userName: bsConfig.user,
                    accessKey: bsConfig.key,
                    projectName: "BrowserStack Assignment",
                    buildName: process.env.BROWSERSTACK_BUILD_NAME || "El Pais Automation Build",
                    debug: "true",
                    networkLogs: "true"
                }
            };

            // Headless execution for BrowserStack desktop browsers
            if (process.env.BROWSER_NAME === 'chrome') {
                capabilities['goog:chromeOptions'] = { args: ['--headless=new'] };
            }

            return new Builder()
                .usingServer('http://hub-cloud.browserstack.com/wd/hub')
                .withCapabilities(capabilities)
                .build();
        } else {
            // Local execution
            const options = new chrome.Options();
            options.addArguments('--start-maximized');
            options.addArguments('--lang=es');
            options.addArguments('--disable-notifications');
            options.addArguments('--disable-popup-blocking');
            options.addArguments('--no-sandbox');
            options.addArguments('--disable-dev-shm-usage');

            let builder = new Builder()
                .forBrowser('chrome')
                .setChromeOptions(options);

            try {
                const service = new chrome.ServiceBuilder(require('chromedriver').path);
                builder = builder.setChromeService(service);
            } catch (e) {
                // Ignore BrowserStack SDK override
            }

            return await builder.build();
        }
    }
}

module.exports = DriverFactory;
