# BrowserStack El País Assignment

This project is a Selenium WebDriver automation suite built with Node.js and Jest. It scrapes the first five articles from the Opinion section of El País, translates their titles using the Rapid Translate Multi Traduction API, downloads their cover images, and performs word frequency analysis.

## Project Overview

- **Language:** JavaScript (ES6+)
- **Environment:** Node.js
- **Framework:** Jest
- **Automation Tool:** Selenium WebDriver
- **Architecture:** Page Object Model (POM)

## Folder Structure

```
browserstack-elpais-assignment/
├── src/
│   ├── config/          # Configurations for BrowserStack and WebDriver
│   ├── pages/           # Page Object Model classes
│   ├── utils/           # Helper utilities (logger, wordCounter)
│   └── tests/           # Main Jest test suites
├── output/              # Device-specific folders generated during runtime
│   └── <device_run_id>/ # E.g., chrome_windows_worker_1
│       ├── article_contents.txt
│       ├── translated_titles.txt
│       ├── repeated_words.txt
│       └── images/      # Downloaded cover images
├── browserstack.yml     # BrowserStack Automate configuration
├── jest.config.js       # Jest configuration
├── package.json         # Dependencies and NPM scripts
├── .env.sample          # Environment variables template
└── .gitignore           # Git ignore rules
```

## Features

- Navigates to El País and accepts cookies automatically.
- Scrapes the title, content, and cover images of the first five Opinion articles.
- Intelligently batches and translates Spanish titles to English using the Rapid Translate Multi Traduction API.
- Analyzes word frequency across translated titles.
- Configured for local execution and parallel BrowserStack Automate execution across 5 environments (Windows 10 Chrome, Windows 11 Chrome/Firefox/Edge, and Android Mobile).
- Implements resilient error handling for Anti-Bot CAPTCHAs (DataDome). The script will gracefully time out and explicitly fail the test if the IP is hard-blocked.
- Outputs files into completely separated folders based on the OS and Jest Worker ID to prevent parallel processes from overwriting each other's files.

## Installation

1. Clone the repository or navigate to the project directory:
   ```bash
   cd browserstack-elpais-assignment
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Setup Environment Variables:
   Copy the `.env.sample` file to `.env` and fill in your BrowserStack and RapidAPI credentials.
   ```bash
   cp .env.sample .env
   ```

## Environment Variables

Inside your `.env` file, ensure the following are set:

```env
BROWSERSTACK_USERNAME=your_username
BROWSERSTACK_ACCESS_KEY=your_access_key
BROWSERSTACK_BUILD_NAME=El Pais Assignment Local Build
RAPIDAPI_KEY=your_rapidapi_key
```

## Running Locally

To run the automation locally (it will use headed Chrome by default):

```bash
npm run local
```

## Running on BrowserStack

To execute the tests in parallel on BrowserStack across the configured 5 platforms:

```bash
npm run browserstack
```

## Expected Output

- **Console Output:** Colored logs indicating the progress of scraping, downloading, and translating, followed by a word frequency table.
- **`output/<device_id>/article_contents.txt`:** Contains the raw title and text content of the 5 scraped articles for that specific device.
- **`output/<device_id>/translated_titles.txt`:** Contains the original Spanish titles mapped to their English translations.
- **`output/<device_id>/repeated_words.txt`:** Contains the word frequency analysis (words occurring > 2 times).
- **`output/<device_id>/images/`:** Contains up to 5 `.jpg` images downloaded from the articles.

## Design Decisions

- **Page Object Model:** Used to separate element locators and page interactions from test logic, adhering to SOLID principles.
- **Robust Selectors:** Relies on semantic HTML tags (`<article>`, `<h2>`, `<p>`) rather than fragile, dynamically obfuscated CSS classes to ensure the script survives layout changes across Desktop and Mobile.
- **Parallel Output Management:** Uses `JEST_WORKER_ID` and browser capabilities to generate unique directory names for each parallel run, completely eliminating race conditions and file overwriting on BrowserStack.
- **Graceful CAPTCHA Failure:** Enterprise firewalls like DataDome often hard-block cloud data center IPs. The script detects this block, throws a clear and explicit failure, and exits cleanly instead of infinitely hanging or crashing the entire test suite.
- **Rapid API Batching:** Instead of looping HTTP requests, all titles are collected and sent in a single JSON payload to the Rapid API endpoint for maximum efficiency.
