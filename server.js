const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
function normalizeUrl(input) {
    let urlString = (input || '').trim();
    if (!urlString) {
        throw new Error('URL is required');
    }

    if (!/^https?:\/\//i.test(urlString)) {
        urlString = 'https://' + urlString;
    }
    try {
        const url = new URL(urlString);
        return url.toString();
    } catch (err) {
        throw new Error('Invalid URL');
    }
}

app.get('/api/fetch', async (req, res) => {
    try {
        const inputUrl = req.query.url;
        const normalized = normalizeUrl(inputUrl);

        const response = await fetch(normalized);
        if (!response.ok) {
            return res.status(502).json({
                error: `Failed to fetch URL. Status: ${response.status} ${response.statusText}`,
            });
        }

        const html = await response.text();
        const baseTag = `<base href="${normalized}">`;
        let finalHtml;

        if (/<head[\s>]/i.test(html)) {
            finalHtml = html.replace(/<head(\s*>)/i, match => match + "\n" + baseTag + "\n");
        } else {
            finalHtml = baseTag + "\n" + html;
        }

        res.type('text/html').send(finalHtml);
    } catch (err) {
        console.error(err);
        const message = err.message === 'URL is required' || err.message === 'Invalid URL'
            ? err.message
            : 'Unable to fetch the requested URL.';
        const status = message === 'Unable to fetch the requested URL.' ? 500 : 400;
        res.status(status).json({ error: message });
    }
});

app.listen(PORT, () => {
    console.log(`Web browser app listening on http://localhost:${PORT}`);
});
