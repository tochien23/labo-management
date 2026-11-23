const fs = require('fs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const { Odontogram } = require('react-odontogram');

const html = ReactDOMServer.renderToString(
  React.createElement(Odontogram, { notation: 'fdi', theme: 'light', layout: 'full' })
);

const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Odontogram</title>
  <style>
    body { background: #f8fafc; display: flex; justify-content: center; padding: 40px; }
    svg { max-width: 900px; height: auto; }
  </style>
</head>
<body>
  ${html}
</body>
</html>`;

fs.writeFileSync('C:/Users/tochi/.gemini/antigravity/brain/ef8fe5df-a40d-4711-ba88-41af6a719127/scratch/odontogram-rendered.html', fullHtml);
console.log('Successfully rendered! Length:', html.length);

