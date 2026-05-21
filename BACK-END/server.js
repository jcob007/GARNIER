const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { initDb, dbAll, dbRun, dbGet } = require('./database');
const { processAndIndexPDF, generateRAGAnswer } = require('./rag-engine');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and parsing of JSON/URL-encoded request bodies
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static assets from 'FRONT-END' directory
app.use(express.static(path.join(__dirname, '../FRONT-END')));

// Configure Multer for PDF uploads inside BACK-END/uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Save with unique name to avoid naming collisions
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// Reject non-PDF files
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten archivos en formato PDF (.pdf)'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB limit
});

// ==========================================
// API REST - ENDPOINTS
// ==========================================

/**
 * 1. POST /api/chat - Query the RAG Engine
 */
app.post('/api/chat', async (req, res) => {
  const { question } = req.body;
  if (!question || question.trim() === '') {
    return res.status(400).json({ error: 'La pregunta no puede estar vacía' });
  }

  try {
    console.log(`Consulta recibida: "${question}"`);
    
    // Execute RAG Search and Response generation
    const response = await generateRAGAnswer(question.trim());

    // Save to queries log
    await dbRun(
      "INSERT INTO queries_log (question, answer, document_sources, was_resolved, escalated) VALUES (?, ?, ?, ?, ?)",
      [
        question.trim(),
        response.answer,
        JSON.stringify(response.sources),
        response.was_resolved,
        response.was_resolved === 0 ? 1 : 0
      ]
    );

    return res.json({
      answer: response.answer,
      sources: response.sources,
      was_resolved: response.was_resolved
    });
  } catch (error) {
    console.error('Error en /api/chat:', error);
    return res.status(500).json({ 
      error: 'Ocurrió un error al procesar tu consulta con el asistente de IA.' 
    });
  }
});

/**
 * 2. GET /api/documents - List all loaded documents
 */
app.get('/api/documents', async (req, res) => {
  try {
    const docs = await dbAll("SELECT * FROM documents ORDER BY uploaded_at DESC");
    return res.json(docs);
  } catch (error) {
    console.error('Error en GET /api/documents:', error);
    return res.status(500).json({ error: 'Error al obtener la lista de documentos.' });
  }
});

/**
 * 3. POST /api/documents - Upload and index PDF
 */
app.post('/api/documents', upload.single('pdf'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Debes proporcionar un archivo PDF' });
  }

  const filePath = req.file.path;
  const filename = req.file.filename;
  const originalTitle = req.file.originalname.replace('.pdf', '');
  const size = req.file.size;

  try {
    console.log(`Subiendo e indexando PDF: ${req.file.originalname} (${size} bytes)`);
    
    // Extract text and chunk PDF into MySQL document_chunks
    const indexResult = await processAndIndexPDF(filePath, filename, originalTitle, size);
    
    // Retrieve the newly created document details
    const newDoc = await dbGet("SELECT * FROM documents WHERE id = ?", [indexResult.documentId]);

    return res.status(201).json({
      success: true,
      message: `Documento "${originalTitle}" cargado e indexado con éxito en ${indexResult.chunkCount} fragmentos.`,
      document: newDoc
    });
  } catch (error) {
    console.error('Error procesando PDF:', error);
    
    // Clean up uploaded file if processing failed
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    return res.status(500).json({ 
      error: `Error al procesar e indexar el archivo PDF: ${error.message}` 
    });
  }
});

/**
 * 4. PATCH /api/documents/:id - Toggle document active status
 */
app.patch('/api/documents/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // Expecting status: 1 (active) or 0 (inactive)

  if (status !== 0 && status !== 1) {
    return res.status(400).json({ error: 'Estado de documento inválido. Debe ser 0 o 1.' });
  }

  try {
    const doc = await dbGet("SELECT id FROM documents WHERE id = ?", [id]);
    if (!doc) {
      return res.status(404).json({ error: 'Documento no encontrado.' });
    }

    await dbRun("UPDATE documents SET status = ? WHERE id = ?", [status, id]);
    return res.json({ success: true, message: `Estado del documento actualizado con éxito.` });
  } catch (error) {
    console.error('Error actualizando documento:', error);
    return res.status(500).json({ error: 'Error al actualizar el estado del documento.' });
  }
});

/**
 * 5. DELETE /api/documents/:id - Delete a document and its chunks
 */
app.delete('/api/documents/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const doc = await dbGet("SELECT filename FROM documents WHERE id = ?", [id]);
    if (!doc) {
      return res.status(404).json({ error: 'Documento no encontrado.' });
    }

    // Delete physical file from uploads folder
    const filePath = path.join(uploadsDir, doc.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete database records (cascades to document_chunks)
    await dbRun("DELETE FROM documents WHERE id = ?", [id]);

    return res.json({ success: true, message: 'Documento y sus datos eliminados con éxito.' });
  } catch (error) {
    console.error('Error eliminando documento:', error);
    return res.status(500).json({ error: 'Error al eliminar el documento.' });
  }
});

/**
 * 6. GET /api/unresolved - Get all unresolved query escalations
 */
app.get('/api/unresolved', async (req, res) => {
  try {
    const list = await dbAll("SELECT * FROM unresolved_queries ORDER BY timestamp DESC");
    return res.json(list);
  } catch (error) {
    console.error('Error obteniendo casos no resueltos:', error);
    return res.status(500).json({ error: 'Error al obtener la cola de escalación.' });
  }
});

/**
 * 7. POST /api/unresolved/:id/respond - Answer an unresolved HR query
 */
app.post('/api/unresolved/:id/respond', async (req, res) => {
  const { id } = req.params;
  const { response } = req.body;

  if (!response || response.trim() === '') {
    return res.status(400).json({ error: 'La respuesta de RH no puede estar vacía.' });
  }

  try {
    const query = await dbGet("SELECT id, question FROM unresolved_queries WHERE id = ?", [id]);
    if (!query) {
      return res.status(404).json({ error: 'Consulta no encontrada en la cola.' });
    }

    // Mark as answered
    await dbRun(
      "UPDATE unresolved_queries SET status = 'respondida', admin_response = ? WHERE id = ?",
      [response.trim(), id]
    );

    // Log resolution in history
    await dbRun(
      "INSERT INTO queries_log (question, answer, was_resolved, escalated) VALUES (?, ?, 1, 0)",
      [`[RESPUESTA RH] A la consulta: "${query.question}"`, `Respuesta de RH: ${response.trim()}`, 1, 0]
    );

    return res.json({ success: true, message: 'Respuesta guardada y caso resuelto con éxito.' });
  } catch (error) {
    console.error('Error respondiendo caso de RH:', error);
    return res.status(500).json({ error: 'Error al registrar la respuesta en el sistema.' });
  }
});

/**
 * 8. GET /api/stats - Dashboard analytics endpoints
 */
app.get('/api/stats', async (req, res) => {
  try {
    // Aggregated metrics
    const totalQueries = await dbGet("SELECT COUNT(*) as count FROM queries_log");
    const resolvedQueries = await dbGet("SELECT COUNT(*) as count FROM queries_log WHERE was_resolved = 1");
    const pendingEscalations = await dbGet("SELECT COUNT(*) as count FROM unresolved_queries WHERE status = 'pendiente'");
    const totalDocuments = await dbGet("SELECT COUNT(*) as count FROM documents WHERE status = 1");
    
    // Top 5 frequent questions
    const frequent = await dbAll("SELECT question, count FROM frequent_questions ORDER BY count DESC LIMIT 5");
    
    // Log of recent queries
    const recentQueries = await dbAll("SELECT id, timestamp, question, was_resolved, escalated FROM queries_log ORDER BY timestamp DESC LIMIT 7");

    // Generate date queries over past 7 days for visual charting (MySQL-native date functions)
    const queriesOverTime = await dbAll(`
      SELECT DATE(timestamp) as date_label, COUNT(*) as count, SUM(was_resolved) as resolved
      FROM queries_log
      WHERE timestamp >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(timestamp)
      ORDER BY DATE(timestamp) ASC
    `);

    return res.json({
      metrics: {
        totalQueries: totalQueries ? totalQueries.count : 0,
        resolvedRate: totalQueries && totalQueries.count > 0 ? Math.round((resolvedQueries.count / totalQueries.count) * 100) : 100,
        pendingEscalations: pendingEscalations ? pendingEscalations.count : 0,
        totalDocuments: totalDocuments ? totalDocuments.count : 0
      },
      frequent,
      recentQueries,
      queriesOverTime
    });
  } catch (error) {
    console.error('Error en /api/stats:', error);
    return res.status(500).json({ error: 'Error al compilar estadísticas de analíticas.' });
  }
});

/**
 * 9. GET /api/settings - Retrieve configurations
 */
app.get('/api/settings', async (req, res) => {
  try {
    // MySQL keyword-safe backticks
    const apiKeyRow = await dbGet("SELECT `value` FROM settings WHERE `key` = 'api_key_gemini'");
    const providerRow = await dbGet("SELECT `value` FROM settings WHERE `key` = 'ai_provider'");
    
    // Partially mask API key for security
    let maskedKey = '';
    if (apiKeyRow && apiKeyRow.value) {
      const keyVal = apiKeyRow.value;
      maskedKey = keyVal.substring(0, 4) + '•'.repeat(Math.max(keyVal.length - 8, 8)) + keyVal.substring(keyVal.length - 4);
    }

    return res.json({
      ai_provider: providerRow ? providerRow.value : 'local',
      api_key_gemini: maskedKey,
      has_key: apiKeyRow && apiKeyRow.value ? true : false
    });
  } catch (error) {
    console.error('Error en GET /api/settings:', error);
    return res.status(500).json({ error: 'Error al recuperar configuraciones del servidor.' });
  }
});

/**
 * 10. POST /api/settings - Update settings
 */
app.post('/api/settings', async (req, res) => {
  const { api_key_gemini, ai_provider } = req.body;

  try {
    if (ai_provider) {
      await dbRun("REPLACE INTO settings (`key`, `value`) VALUES ('ai_provider', ?)", [ai_provider]);
    }

    // Only update API Key if it is passed and not the masked dummy placeholder
    if (api_key_gemini !== undefined && !api_key_gemini.includes('•••')) {
      await dbRun("REPLACE INTO settings (`key`, `value`) VALUES ('api_key_gemini', ?)", [api_key_gemini.trim()]);
    }

    return res.json({ success: true, message: 'Configuraciones guardadas correctamente.' });
  } catch (error) {
    console.error('Error actualizando configuraciones:', error);
    return res.status(500).json({ error: 'Error al actualizar configuraciones en la base de datos.' });
  }
});

/**
 * 11. POST /api/survey - Save anonymous survey responses
 */
app.post('/api/survey', async (req, res) => {
  const { responses } = req.body;

  if (!responses || typeof responses !== 'object' || Object.keys(responses).length === 0) {
    return res.status(400).json({ error: 'Las respuestas de la encuesta no pueden estar vacías.' });
  }

  try {
    console.log(`Encuesta recibida con ${Object.keys(responses).length} respuestas.`);
    
    await dbRun(
      "INSERT INTO surveys (responses) VALUES (?)",
      [JSON.stringify(responses)]
    );

    return res.status(201).json({
      success: true,
      message: 'Encuesta registrada exitosamente. ¡Gracias por tu participación!'
    });
  } catch (error) {
    console.error('Error guardando encuesta:', error);
    return res.status(500).json({
      error: 'Ocurrió un error al guardar la encuesta. Intenta de nuevo.'
    });
  }
});

// ==========================================
// STARTUP SERVER
// ==========================================
async function startServer() {
  try {
    console.log("Inicializando base de datos en MySQL...");
    await initDb();
    
    app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`  Garnier HR Assistant - Servidor en Ejecución`);
      console.log(`  Acceso al Chat/Admin: http://localhost:${PORT}`);
      console.log(`=======================================================`);
    });
  } catch (error) {
    console.error("Error grave en el arranque del servidor Garnier HR:", error);
    process.exit(1);
  }
}

startServer();
