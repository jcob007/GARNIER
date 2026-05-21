const fs = require('fs');
const pdfParse = require('pdf-parse');
const { dbRun, dbAll, dbGet } = require('./database');
const https = require('https');

// Spanish stop words to filter out from query for high fidelity matching
const SPANISH_STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas',
  'de', 'del', 'a', 'al', 'en', 'y', 'o', 'u', 'pero', 'mas', 'si',
  'para', 'por', 'con', 'sin', 'sobre', 'bajo', 'entre', 'hacia', 'hasta',
  'este', 'esta', 'estos', 'estas', 'ese', 'esa', 'esos', 'esas',
  'mi', 'tu', 'su', 'mis', 'tus', 'sus', 'yo', 'tu', 'el', 'ella', 'nosotros',
  'que', 'quien', 'cual', 'como', 'cuando', 'donde', 'porque', 'como', 'cual',
  'tengo', 'tiene', 'tienen', 'hacer', 'hace', 'hacen', 'solicitar', 'pedir',
  'esta', 'este', 'es', 'son', 'ser', 'estar', 'dias', 'dia', 'como', 'cual',
  'sobre', 'para', 'dentro', 'fuera', 'antes', 'despues', 'durante'
]);

/**
 * Process a PDF file, extract text, chunk it and save it to the database.
 */
async function processAndIndexPDF(filePath, filename, originalTitle, size) {
  const dataBuffer = fs.readFileSync(filePath);
  
  // Extract text and pages
  const data = await pdfParse(dataBuffer);
  
  // Insert document record into SQL
  const docResult = await dbRun(
    "INSERT INTO documents (filename, title, size) VALUES (?, ?, ?)",
    [filename, originalTitle, size]
  );
  const documentId = docResult.id;
  
  const text = data.text;
  const pages = text.split(/\n\s*\n\s*\n|\f/); // Split by form feeds or large newlines

  let chunkCount = 0;
  
  for (let p = 0; p < pages.length; p++) {
    const pageText = pages[p].trim();
    if (!pageText || pageText.length < 20) continue;
    
    const pageNum = p + 1;
    
    // Chunk pageText into chunks of ~600-800 characters
    const chunks = chunkText(pageText, 700);
    
    for (let c = 0; c < chunks.length; c++) {
      const chunkContent = chunks[c];
      
      // Attempt to identify section title (e.g. Look at the first line or capital letter headers)
      let sectionTitle = "General";
      const firstLine = chunkContent.split('\n')[0].trim();
      if (firstLine.length > 5 && firstLine.length < 80 && !firstLine.includes('.') && isNaN(firstLine)) {
        sectionTitle = firstLine;
      }

      await dbRun(
        "INSERT INTO document_chunks (document_id, content, page_number, section_title) VALUES (?, ?, ?, ?)",
        [documentId, chunkContent, pageNum, sectionTitle]
      );
      chunkCount++;
    }
  }

  return { documentId, chunkCount };
}

/**
 * Simple semantic-preserving chunking helper
 */
function chunkText(text, size) {
  const words = text.split(/\s+/);
  const chunks = [];
  let currentChunk = [];
  let currentLength = 0;

  for (const word of words) {
    currentChunk.push(word);
    currentLength += word.length + 1; // including space

    if (currentLength >= size) {
      chunks.push(currentChunk.join(' '));
      // keep overlap of ~10 words for context continuity
      currentChunk = currentChunk.slice(-10);
      currentLength = currentChunk.join(' ').length;
    }
  }

  if (currentChunk.length > 0 && currentChunk.join(' ').trim().length > 10) {
    chunks.push(currentChunk.join(' '));
  }

  return chunks;
}

/**
 * Clean and tokenize text for matching
 */
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[¿?¡!.,;:()\-–]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 1);
}

/**
 * Retrieve the most relevant chunks using a hybrid keyword/semantic density search
 */
async function searchChunks(queryText, topK = 3) {
  // Get active documents first
  const activeDocs = await dbAll("SELECT id, title, filename FROM documents WHERE status = 1");
  if (activeDocs.length === 0) {
    return [];
  }

  const activeDocIds = activeDocs.map(d => d.id);
  const docMap = new Map(activeDocs.map(d => [d.id, d]));

  // Get all chunks for active documents
  const sql = `
    SELECT id, document_id, content, page_number, section_title 
    FROM document_chunks 
    WHERE document_id IN (${activeDocIds.join(',')})
  `;
  const chunks = await dbAll(sql);
  
  const queryTokens = tokenize(queryText);
  const searchTokens = queryTokens.filter(t => !SPANISH_STOP_WORDS.has(t));
  
  // Fallback to all tokens if empty (e.g. "cómo hacer")
  const tokensToMatch = searchTokens.length > 0 ? searchTokens : queryTokens;

  if (tokensToMatch.length === 0) return [];

  // Score each chunk
  const scoredChunks = chunks.map(chunk => {
    const chunkContentLower = chunk.content.toLowerCase();
    const sectionLower = (chunk.section_title || '').toLowerCase();
    const docTitleLower = docMap.get(chunk.document_id).title.toLowerCase();

    let score = 0;
    let matchCount = 0;
    
    // 1. Token Match and Proximity
    tokensToMatch.forEach((token, index) => {
      // Direct token match in content
      const regex = new RegExp('\\b' + token + '\\b', 'g');
      const matches = chunkContentLower.match(regex);
      if (matches) {
        score += matches.length * 10; // 10 points per occurrence
        matchCount++;
      } else if (chunkContentLower.includes(token)) {
        // partial word match
        score += 3;
      }

      // Title/Section Match Boost (very strong signals)
      if (sectionLower.includes(token)) {
        score += 25; // 25 points boost for matching section header
      }
      if (docTitleLower.includes(token)) {
        score += 20; // 20 points boost for matching document name
      }
    });

    // 2. Phrase density boost: if tokens are close to each other, raise the score
    if (matchCount > 1) {
      score += (matchCount / tokensToMatch.length) * 50; // proportional density bonus
      
      // Check for exact two-word sequences from query
      for (let i = 0; i < tokensToMatch.length - 1; i++) {
        const bigram = tokensToMatch[i] + ' ' + tokensToMatch[i+1];
        if (chunkContentLower.includes(bigram)) {
          score += 40; // High bonus for sequence match
        }
      }
    }

    const docInfo = docMap.get(chunk.document_id);
    return {
      chunk,
      score,
      filename: docInfo.filename,
      docTitle: docInfo.title
    };
  });

  // Sort and filter chunks that have at least some relevance (score > 10)
  const results = scoredChunks
    .filter(item => item.score > 8)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return results;
}

/**
 * Query external Gemini API using https module
 */
function callGeminiAPI(apiKey, promptContent) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      contents: [{
        parts: [{
          text: promptContent
        }]
      }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1000
      }
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let responseBody = '';
      
      res.on('data', (chunk) => {
        responseBody += chunk;
      });

      res.on('end', () => {
        try {
          const jsonResponse = JSON.parse(responseBody);
          if (res.statusCode !== 200) {
            reject(new Error(jsonResponse.error?.message || `API error status: ${res.statusCode}`));
            return;
          }
          
          const generatedText = jsonResponse.candidates?.[0]?.content?.parts?.[0]?.text;
          if (generatedText) {
            resolve(generatedText.trim());
          } else {
            reject(new Error('Formato de respuesta de Gemini inválido'));
          }
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Generate full corporate RAG response based on matches and user API Keys
 */
async function generateRAGAnswer(question) {
  const matches = await searchChunks(question, 3);
  
  // Fetch API Key settings (MySQL keyword-safe backticks)
  const apiKeyRow = await dbGet("SELECT `value` FROM settings WHERE `key` = 'api_key_gemini'");
  const apiKey = apiKeyRow ? apiKeyRow.value : '';
  const providerRow = await dbGet("SELECT `value` FROM settings WHERE `key` = 'ai_provider'");
  const provider = providerRow ? providerRow.value : 'local';

  // If matches are extremely weak or non-existent, it means the query is outside internal documentation.
  if (matches.length === 0 || matches[0].score < 12) {
    // Record in unanswered query table
    await dbRun(
      "INSERT IGNORE INTO unresolved_queries (question) VALUES (?)",
      [question]
    );

    return {
      answer: "Lo lamento, pero actualmente no logré encontrar políticas, reglamentos o información oficial sobre esa consulta en la documentación corporativa cargada en el sistema de Garnier. \n\nPara brindarte una solución correcta, **he escalado automáticamente tu caso al equipo de Recursos Humanos**. Un representante de RH revisará tu consulta y te dará una respuesta oficial directamente a tu correo corporativo en un plazo no mayor a 24 horas.",
      sources: [],
      was_resolved: 0
    };
  }

  // Record frequent question count increment
  try {
    const existingFreq = await dbGet("SELECT id, count FROM frequent_questions WHERE question = ?", [question]);
    if (existingFreq) {
      await dbRun("UPDATE frequent_questions SET count = count + 1 WHERE id = ?", [existingFreq.id]);
    } else {
      const cleanLabel = question.length > 50 ? (question.substring(0, 47) + "...") : question;
      await dbRun("INSERT IGNORE INTO frequent_questions (question, count) VALUES (?, 1)", [cleanLabel]);
    }
  } catch (err) {
    console.error("Error logging frequent question:", err);
  }

  // Construct context string
  const contextText = matches.map((m, idx) => {
    return `[FUENTE ${idx + 1}]: Documento: "${m.docTitle}" (${m.filename}) | Sección: "${m.chunk.section_title || 'General'}" | Página: ${m.chunk.page_number}\nCONTENIDO: ${m.chunk.content}\n`;
  }).join('\n');

  const prompt = `Eres el "Garnier HR Assistant", un asistente inteligente de Recursos Humanos de la empresa Garnier.
Tu objetivo es responder de manera amable, sumamente profesional y clara a los empleados corporativos basándote ÚNICAMENTE en la documentación oficial proporcionada.

REGLAS CRÍTICAS:
1. Responde basándote estrictamente en el CONTEXTO que te proveo a continuación. 
2. Si el CONTEXTO no contiene información suficiente para responder completamente a la pregunta del empleado, o si hay contradicciones importantes, di de forma profesional que no posees la información oficial en los manuales actuales y que el caso será escalado automáticamente a Recursos Humanos. NO inventes ningún detalle.
3. Habla siempre en primera persona del plural ("En Garnier ofrecemos...", "Nuestras políticas indican..."). Mantén un tono cálido, corporativo e informativo.
4. Cita OBLIGATORIAMENTE las fuentes que usaste de forma legible. Ejemplo al final: "*(Fuente: Reglamento Interno de Trabajo, Sección Beneficios, Pág. 4)*".
5. Nunca menciones términos como "RAG", "Base de datos", "chunks", "contexto proveído" o "modelo de lenguaje". Actúa como un agente experto real.

CONTEXTO OFICIAL CARGADO:
${contextText}

PREGUNTA DEL EMPLEADO:
${question}

RESPUESTA CÁLIDA Y PROFESIONAL:`;

  if (apiKey && apiKey.trim().length > 10 && provider === 'gemini') {
    try {
      console.log("Generando respuesta utilizando el modelo Gemini 1.5 Flash de producción...");
      const answerText = await callGeminiAPI(apiKey.trim(), prompt);
      
      const sources = matches.map(m => ({
        filename: m.filename,
        title: m.docTitle,
        page: m.chunk.page_number,
        section: m.chunk.section_title || 'General'
      }));

      return {
        answer: answerText,
        sources: sources,
        was_resolved: 1
      };
    } catch (err) {
      console.error("Error calling Gemini API, falling back to Local NLP synthesis:", err);
    }
  }

  // --- LOCAL NLP SYNTHESIS ENGINE (Out of the box fallback) ---
  console.log("Generando respuesta utilizando el Motor NLP Local de Garnier...");
  
  const topMatch = matches[0];
  const secTitle = topMatch.chunk.section_title && topMatch.chunk.section_title !== 'General' 
    ? `en la sección **"${topMatch.chunk.section_title}"**` 
    : 'en las políticas corporativas';
  
  let synthesizedAnswer = `Hola. De acuerdo con nuestra documentación oficial en **${topMatch.docTitle}**, ${secTitle}, te indico lo siguiente:\n\n`;
  
  const paragraphs = topMatch.chunk.content
    .split(/\.\s+\n|\n\n|\.\s+(?=[A-Z])/)
    .map(p => p.trim())
    .filter(p => p.length > 25);
  
  if (paragraphs.length > 0) {
    synthesizedAnswer += paragraphs.slice(0, 3).map(p => {
      let cleanP = p;
      if (!cleanP.endsWith('.')) cleanP += '.';
      return `• ${cleanP}`;
    }).join('\n\n');
  } else {
    synthesizedAnswer += `• ${topMatch.chunk.content}`;
  }
  
  if (matches[1] && matches[1].score > topMatch.score * 0.7 && matches[1].chunk.page_number !== topMatch.chunk.page_number) {
    synthesizedAnswer += `\n\nAdicionalmente, en **${matches[1].docTitle}** (Pág. ${matches[1].chunk.page_number}) se complementa que:\n`;
    const secParagraphs = matches[1].chunk.content.split(/\.\s+/).filter(p => p.length > 30);
    if (secParagraphs.length > 0) {
      synthesizedAnswer += `• ${secParagraphs[0].trim()}.`;
    }
  }

  synthesizedAnswer += `\n\nEspero que esta información te sea de utilidad para resolver tu consulta. Si requieres asistencia adicional para realizar este trámite, no dudes en hacérmelo saber.`;

  const sources = matches.map(m => ({
    filename: m.filename,
    title: m.docTitle,
    page: m.chunk.page_number,
    section: m.chunk.section_title || 'General'
  }));

  return {
    answer: synthesizedAnswer,
    sources: sources,
    was_resolved: 1
  };
}

module.exports = {
  processAndIndexPDF,
  searchChunks,
  generateRAGAnswer
};
