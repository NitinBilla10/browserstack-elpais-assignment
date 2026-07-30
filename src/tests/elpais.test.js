require('dotenv').config();
const DriverFactory = require('../config/driver');
const HomePage = require('../pages/HomePage');
const Logger = require('../utils/logger');
const { countAndSaveRepeatedWords } = require('../utils/wordCounter');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Set a long timeout since scraping, translating, and downloading images takes time
jest.setTimeout(120000);

describe('El País - Customer Engineering Assignment', () => {
    let driver;
    let homePage;

    beforeAll(async () => {
        driver = await DriverFactory.createDriver(process.env.npm_lifecycle_event === 'browserstack' ? 'browserstack' : 'local');
        homePage = new HomePage(driver);
    });

    afterAll(async () => {
        if (driver) {
            await driver.quit();
        }
    });

    test('Scrape first five opinion articles, translate, and analyze', async () => {
        // 1. Visit El País and accept cookies
        Logger.step('Navigating to El País');
        await homePage.open();
        await homePage.acceptCookies();

        // 2. Navigate to Opinion
        await homePage.navigateToOpinion();

        // 3. Scrape First Five Articles
        Logger.step('Extracting Article Data');
        const articles = await homePage.getFirstFiveArticles();
        
        if (articles.length === 0) {
            throw new Error('Test Failed: No articles could be extracted (likely blocked by DataDome CAPTCHA).');
        }
        
        // Get unique platform name for the output folder
        let runId = 'local';
        try {
            const caps = await driver.getCapabilities();
            const browserName = caps.getBrowserName();
            const os = caps.getPlatform() || caps.get('os') || 'unknown_os';
            const workerId = process.env.JEST_WORKER_ID || '1';
            runId = `${browserName}_${os}_worker_${workerId}`.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
        } catch (e) {
            runId = `run_worker_${process.env.JEST_WORKER_ID || '1'}_${Math.random().toString(36).substring(7)}`;
        }

        const deviceDir = path.resolve(__dirname, '../../output', runId);
        if (!fs.existsSync(deviceDir)) fs.mkdirSync(deviceDir, { recursive: true });
        
        // Clear previous article contents file for this device
        const articlesFile = path.join(deviceDir, 'article_contents.txt');
        if (fs.existsSync(articlesFile)) fs.unlinkSync(articlesFile);

        const originalTitles = [];
        let translatedTitles = [];

        for (let i = 0; i < articles.length; i++) {
            const article = articles[i];
            console.log(`\n[Article ${i+1}]`);
            console.log(`Title: ${article.title}`);
            console.log(`Content: ${article.content}`);
            
            // Save to local text file as requested
            let articleOutput = `================================\nArticle ${i+1}\nTitle:\n${article.title}\n\nContent:\n${article.content}\n================================\n\n`;
            fs.appendFileSync(articlesFile, articleOutput);

            originalTitles.push(article.title);

            // Download Cover Image
            if (article.imgUrl) {
                try {
                    const response = await axios.get(article.imgUrl, { responseType: 'arraybuffer' });
                    const imagesDir = path.join(deviceDir, 'images');
                    if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });
                    fs.writeFileSync(path.join(imagesDir, `article_${i+1}.jpg`), response.data);
                } catch (e) {
                    Logger.warning(`Could not download image for Article ${i+1}`);
                }
            }
        }

        // Batch Translate Titles using Rapid API Translator
        if (originalTitles.length > 0) {
            try {
                Logger.info('Translating titles via Rapid API...');
                const response = await axios.post('https://rapid-translate-multi-traduction.p.rapidapi.com/t', {
                    from: "es",
                    to: "en",
                    q: originalTitles
                }, {
                    headers: {
                        'Content-Type': 'application/json',
                        'x-rapidapi-host': 'rapid-translate-multi-traduction.p.rapidapi.com',
                        'x-rapidapi-key': process.env.RAPIDAPI_KEY
                    }
                });
                
                translatedTitles = response.data;
                
                // Save translated titles to the device folder
                let transOutput = '';
                translatedTitles.forEach((trans, idx) => {
                    console.log(`Translated Title: ${trans}`);
                    transOutput += `Spanish:\n${originalTitles[idx]}\n\nEnglish:\n${trans}\n================================\n\n`;
                });
                fs.writeFileSync(path.join(deviceDir, 'translated_titles.txt'), transOutput);
                
            } catch (e) {
                Logger.error(`Translation API Failed: ${e.message}`);
                translatedTitles = originalTitles; // Fallback to original if translation fails
            }
        }

        // 4. Analyze Translated Headers
        countAndSaveRepeatedWords(translatedTitles, deviceDir);
    });
});
