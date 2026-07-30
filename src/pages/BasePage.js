const { By, until } = require('selenium-webdriver');
const { TIMEOUTS } = require('../config/constants');
const Logger = require('../utils/logger');

class BasePage {
    constructor(driver) {
        this.driver = driver;
    }

    async navigateTo(url) {
        await this.driver.get(url);
        await this.solveCaptchaIfPresent();
    }

    /**
     * Mechanical CAPTCHA solver as requested: "if captch comes the just slide it".
     * Includes JS fallback for Mobile where W3C actions fail.
     */
    async solveCaptchaIfPresent() {
        try {
            // Check quickly if the CAPTCHA iframe exists without waiting
            const iframes = await this.driver.findElements(By.css('iframe[title="DataDome CAPTCHA"]'));
            if (iframes.length > 0) {
                Logger.warning('DataDome CAPTCHA detected. Attempting mechanical slide...');
                await this.driver.switchTo().frame(iframes[0]);
                
                // Wait up to 5 seconds for the slider to render
                const slider = await this.driver.wait(until.elementLocated(By.css('.slider')), 5000);
                
                try {
                    // Try W3C Actions API (Works on Chrome/Firefox/Edge Windows)
                    const actions = this.driver.actions({ async: true });
                    await actions.move({ origin: slider })
                                 .press()
                                 .move({ x: 300, y: 0, origin: 'pointer' })
                                 .release()
                                 .perform();
                } catch (actionError) {
                    Logger.warning('W3C Action failed (common on Mobile), using JS fallback...');
                    // JS fallback for Appium Mobile
                    await this.driver.executeScript(`
                        const el = arguments[0];
                        const rect = el.getBoundingClientRect();
                        const x = rect.left + rect.width / 2;
                        const y = rect.top + rect.height / 2;
                        
                        // Dispatch mouse events
                        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: y }));
                        el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x + 300, clientY: y }));
                        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: x + 300, clientY: y }));
                        
                        // Dispatch touch events (for mobile)
                        if (window.TouchEvent) {
                            el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [{clientX: x, clientY: y}] }));
                            el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [{clientX: x + 300, clientY: y}] }));
                            el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [{clientX: x + 300, clientY: y}] }));
                        }
                    `, slider);
                }
                             
                await this.driver.switchTo().defaultContent();
                // Wait for iframe to disappear (means success)
                await this.driver.wait(until.stalenessOf(iframes[0]), 5000).catch(() => {});
                Logger.success('CAPTCHA slide attempted.');
            }
        } catch (e) {
            // If anything goes wrong, safely return to main content
            await this.driver.switchTo().defaultContent().catch(() => {});
        }
    }

    async waitForElement(locator, timeout = TIMEOUTS.EXPLICIT_WAIT) {
        return await this.driver.wait(until.elementLocated(locator), timeout);
    }

    async waitForElementVisible(locator, timeout = TIMEOUTS.EXPLICIT_WAIT) {
        const element = await this.waitForElement(locator, timeout);
        return await this.driver.wait(until.elementIsVisible(element), timeout);
    }

    async click(locator) {
        const element = await this.waitForElementVisible(locator);
        await element.click();
    }

    async getText(locator) {
        const element = await this.waitForElementVisible(locator);
        return await element.getText();
    }
}

module.exports = BasePage;
