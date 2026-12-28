const fs = require('fs');
const os = require('os');
const path = require('path');
const Tesseract = require('tesseract.js');
const pdfParseModule = require('pdf-parse');

const TESSERACT_CACHE_DIR = path.join(os.tmpdir(), 'docverify-tesseract-cache');

async function extractPdfText(buffer) {
  if (typeof pdfParseModule === 'function') {
    const res = await pdfParseModule(buffer);
    return { text: (res.text || '').trim(), confidence: 100 };
  }

  if (typeof pdfParseModule.PDFParse === 'function') {
    const parser = new pdfParseModule.PDFParse({ data: buffer });
    const res = await parser.getText();
    await parser.destroy?.();
    return { text: (res.text || '').trim(), confidence: 100 };
  }

  throw new Error('Unsupported pdf-parse export shape');
}

function extractStructuredFields(rawText) {
  const text = (rawText || '').replace(/\r/g, '');
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Holder Name
  let holderName = '';
  const namePatterns = [
    /(?:holder\s*name|full\s*name|name|candidate|applicant|student)\s*[:\-]\s*([A-Za-z.'-]+(?:[ \t]+[A-Za-z.'-]+){0,3})/i,
    /(?:this\s+certifies\s+that|awarded\s+to|issued\s+to|presented\s+to)[ \t]+([A-Za-z.'-]+(?:[ \t]+[A-Za-z.'-]+){1,3})/i,
  ];
  for (const re of namePatterns) {
    const m = text.match(re);
    if (m?.[1]) {
      holderName = m[1].trim();
      break;
    }
  }

  // 2. Dates (ISO, DD/MM/YYYY, or Month DD, YYYY)
  const dateMatches = new Set();
  const dateRegexes = [
    /\b\d{4}[-/]\d{2}[-/]\d{2}\b/g,
    /\b\d{2}[-/]\d{2}[-/]\d{4}\b/g,
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b/gi,
    /\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}\b/gi,
  ];
  for (const re of dateRegexes) {
    for (const m of text.matchAll(re)) {
      dateMatches.add(m[0].trim());
    }
  }

  // 3. Certificate / Registration / ID Number
  let certificateNumber = '';
  const certPatterns = [
    /(?:certificate\s*(?:no|number|#)|reg(?:istration)?\s*(?:no|number|#)|id\s*(?:no|number|#)|passport\s*(?:no|number)|license\s*(?:no|number)|roll\s*(?:no|number))\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/]{3,24})/i,
    /\b(?:CERT|REG|DOC|ID)[-/][A-Z0-9-]{4,20}\b/,
  ];
  for (const re of certPatterns) {
    const m = text.match(re);
    if (m) {
      certificateNumber = (m[1] || m[0]).trim();
      break;
    }
  }

  // 4. Issuing Organization / Institution
  let issuer = '';
  const labeledIssuer = text.match(/(?:issued\s*by|issuer|organization)\s*[:\-]\s*([^\n]{2,120})/i);
  if (labeledIssuer?.[1]) {
    issuer = labeledIssuer[1].trim();
  } else {
    const issuerLine = lines.find((line) =>
      /\b(university|institute|college|ministry|department|authority|academy|board|council|corporation|inc\.?|ltd\.?)\b/i.test(
        line
      )
    );
    if (issuerLine) {
      issuer = issuerLine.slice(0, 120);
    }
  }

  // 5. Other Alphanumeric Identifiers
  const otherIdentifiers = [];
  for (const m of text.matchAll(/\b[A-Z]{2,6}[-/]\d{4,10}(?:[-/][A-Z0-9]{1,8})?\b/g)) {
    const val = m[0];
    if (val !== certificateNumber && !otherIdentifiers.includes(val)) {
      otherIdentifiers.push(val);
    }
    if (otherIdentifiers.length >= 5) break;
  }

  return {
    holderName,
    dates: Array.from(dateMatches).slice(0, 6),
    certificateNumber,
    issuer,
    otherIdentifiers,
  };
}

async function analyzeDocumentFile(filePath, mimeType) {
  try {
    let rawText = '';
    let confidence = null;

    if (mimeType === 'application/pdf') {
      const buffer = fs.readFileSync(filePath);
      const pdfRes = await extractPdfText(buffer);
      rawText = pdfRes.text;
      confidence = pdfRes.text ? pdfRes.confidence : 0;
    } else if (mimeType === 'image/jpeg' || mimeType === 'image/png') {
      fs.mkdirSync(TESSERACT_CACHE_DIR, { recursive: true });
      const { data } = await Tesseract.recognize(filePath, 'eng', {
        cachePath: TESSERACT_CACHE_DIR,
      });
      rawText = (data?.text || '').trim();
      confidence = typeof data?.confidence === 'number' ? Math.round(data.confidence) : null;
    } else {
      throw new Error(`Unsupported MIME type for OCR: ${mimeType}`);
    }

    const extractedFields = extractStructuredFields(rawText);

    return {
      status: 'completed',
      rawText: rawText.slice(0, 15000),
      confidence,
      extractedFields,
      analyzedAt: new Date(),
      error: '',
    };
  } catch (err) {
    return {
      status: 'failed',
      rawText: '',
      confidence: null,
      extractedFields: {
        holderName: '',
        dates: [],
        certificateNumber: '',
        issuer: '',
        otherIdentifiers: [],
      },
      analyzedAt: new Date(),
      error: err.message || 'OCR analysis failed',
    };
  }
}

module.exports = {
  extractStructuredFields,
  analyzeDocumentFile,
};
