const { By, until } = require('selenium-webdriver');
const BasePage = require('./BasePage');
const { URLS } = require('../config/constants');
const Logger = require('../utils/logger');

class HomePage extends BasePage {
    constructor(driver) {
        super(driver);
        this.cookieAcceptButton = By.id('didomi-notice-agree-button');
        this.opinionLink = By.linkText('Opinión');
        this.articlesLocator = By.css('article.c.c-d.c--m');
    }

    async open() {
        await this.navigateTo(URLS.EL_PAIS_HOME);
    }

    async acceptCookies() {
        try {
            Logger.info('Checking for cookie banner...');
            const btn = await this.waitForElementVisible(this.cookieAcceptButton, 5000);
            await btn.click();
            Logger.success('Accepted cookies.');
        } catch (error) {
            Logger.info('Cookie banner not found or already accepted.');
        }
    }

    async navigateToOpinion() {
        Logger.info('Navigating directly to Opinion section URL...');
        await this.navigateTo('https://elpais.com/opinion/');
        Logger.success('Opened Opinion section.');
    }

    async getFirstFiveArticles() {
        Logger.info('Scraping first 5 opinion articles...');
        // Wait for basic article tags to load
        try {
            await this.waitForElement(By.css('article'));
        } catch (e) {
            Logger.warning('No articles loaded within timeout (possibly blocked by DataDome CAPTCHA).');
            return [];
        }
        const articleElements = await this.driver.findElements(By.css('article'));
        
        const articles = [];
        
        for (let el of articleElements) {
            if (articles.length >= 5) break; // Stop when we have 5 valid articles
            
            let title = 'Title not found';
            try {
                const titleEl = await el.findElement(By.css('h2'));
                title = await titleEl.getText();
            } catch (e) {}

            let content = '';
            try {
                const contentEl = await el.findElement(By.css('p'));
                content = await contentEl.getText();
            } catch (e) {}

            let imgUrl = null;
            try {
                const imgEl = await el.findElement(By.css('img'));
                imgUrl = await imgEl.getAttribute('src');
            } catch (e) {}
            
            // Only push valid articles to avoid grabbing empty layout containers
            if (title !== 'Title not found' && title.trim().length > 0) {
                articles.push({ title, content, imgUrl });
            }
        }
        
        if (articles.length === 0) {
            Logger.warning('Could not find any articles with standard h2/p tags.');
        }
        
        return articles;
    }
}

module.exports = HomePage;
