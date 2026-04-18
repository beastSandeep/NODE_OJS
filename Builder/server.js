require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs-extra');

const app = express();
const PORT = 3000;

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'src', 'views'));

app.use(express.static(path.join(__dirname, 'src', 'public')));
app.use(express.urlencoded({ extended: true }));

// Builder Homepage - The Form
app.get('/', (req, res) => {
    res.render('dashboard');
});

// The Generation Logic
app.post('/generate', async (req, res) => {
    const { name, description, issn, theme, color, editorialBoardJSON } = req.body;
    const safeName = name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const exportPath = path.join(__dirname, '..', 'exports', safeName);
    const templatePath = path.join(__dirname, '..', 'Templates', theme);

    try {
        // Parse Editorial Board
        let editorialBoard = [];
        try {
            editorialBoard = JSON.parse(editorialBoardJSON || '[]');
        } catch (e) {
            console.error('Error parsing editorial board JSON:', e);
        }

        // 1. Check if template exists
        if (!fs.existsSync(templatePath)) {
            return res.status(400).send(`Template ${theme} not found.`);
        }

        // 2. Clear destination if exists
        if (fs.existsSync(exportPath)) {
            await fs.remove(exportPath);
        }

        // 3. Copy Template to Export folder (excluding node_modules and package-lock.json)
        await fs.copy(templatePath, exportPath, {
            filter: (src) => {
                const basename = path.basename(src);
                return basename !== 'node_modules' && basename !== 'package-lock.json';
            }
        });

        // 4. Inject Journal Data into config/journal.json
        const journalConfig = {
            name,
            description,
            issn,
            themeColor: color,
            editorialBoard: editorialBoard
        };
        await fs.writeJson(path.join(exportPath, 'config', 'journal.json'), journalConfig, { spaces: 2 });

        // 5. Create a default .env for the exported site
        const envContent = `PORT=4000
MONGODB_URI=mongodb://localhost:27017/journal_${safeName}
`;
        await fs.writeFile(path.join(exportPath, '.env'), envContent);

        res.render('success', { name, path: exportPath });
    } catch (err) {
        console.error('Generation Error:', err);
        res.status(500).send('An error occurred during generation.');
    }
});

app.listen(PORT, () => {
    console.log(`Builder Dashboard running at http://localhost:${PORT}`);
});
