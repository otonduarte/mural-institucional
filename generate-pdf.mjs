import puppeteer from 'puppeteer-core';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

(async () => {
  console.log('Iniciando o Chrome...');
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox']
  });
  
  console.log('Abrindo nova página...');
  const page = await browser.newPage();
  
  const htmlPath = join(__dirname, 'manual.html');
  const htmlContent = fs.readFileSync(htmlPath, 'utf8');
  
  console.log('Carregando conteúdo HTML...');
  await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
  
  const pdfPath = join(__dirname, 'Manual-Programa-Presenca.pdf');
  
  console.log('Gerando PDF...');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
    printBackground: true
  });
  
  await browser.close();
  console.log('PDF gerado com sucesso em:', pdfPath);
})();
