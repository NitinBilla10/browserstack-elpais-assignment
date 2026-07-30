const fs = require('fs');
const path = require('path');
const Logger = require('./logger');

function countAndSaveRepeatedWords(titles, deviceDir) {
    Logger.step("Word Frequency Analysis (Occurrences > 2)");
    
    const frequency = {};
    titles.forEach(title => {
        // Lowercase and strip punctuation
        const words = title
            .toLowerCase()
            .replace(/[.,/#!$%^&*;:{}=\-_`~()""'']/g, '')
            .split(/\s+/)
            .filter(word => word.length > 0);

        words.forEach(word => {
            frequency[word] = (frequency[word] || 0) + 1;
        });
    });

    const entries = Object.entries(frequency)
        .filter(([_, count]) => count > 2)
        .sort((a, b) => b[1] - a[1]);
    
    let outputContent = "================================\n";
    outputContent += "Words repeated more than twice:\n";
    outputContent += "================================\n\n";

    if (entries.length === 0) {
        const msg = "No words found appearing more than two times.";
        Logger.info(msg);
        outputContent += msg + "\n";
    } else {
        entries.forEach(([word, count]) => {
            console.log(`${word} : ${count}`);
            outputContent += `${word} : ${count}\n`;
        });
    }

    try {
        if (!fs.existsSync(deviceDir)) {
            fs.mkdirSync(deviceDir, { recursive: true });
        }
        const outputPath = path.join(deviceDir, `repeated_words.txt`);
        fs.writeFileSync(outputPath, outputContent);
        Logger.success(`Saved repeated words analysis to: ${outputPath}`);
    } catch (e) {
        Logger.error(`Failed to save repeated words file: ${e.message}`);
    }
}

module.exports = { countAndSaveRepeatedWords };
