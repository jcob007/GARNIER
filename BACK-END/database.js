const mysql = require('mysql2/promise');
require('dotenv').config();

let pool;

// Helper wrapper functions to use async/await with mysql2 pool
async function dbRun(sql, params = []) {
  if (!pool) {
    throw new Error("Base de datos no inicializada. Llama a initDb primero.");
  }
  
  // Adapt SQL query syntax from SQLite to MySQL
  let cleanSql = sql
    .replace(/INSERT OR IGNORE/gi, 'INSERT IGNORE')
    .replace(/INSERT OR REPLACE/gi, 'REPLACE')
    .replace(/datetime\('now'/gi, 'NOW(')
    .replace(/datetime\("now"/gi, 'NOW(')
    .replace(/date\('now'/gi, 'CURDATE(')
    .replace(/date\("now"/gi, 'CURDATE(')
    .replace(/datetime\('now',\s*'-2 days'\)/gi, "DATE_SUB(NOW(), INTERVAL 2 DAY)")
    .replace(/datetime\('now',\s*'-1 days'\)/gi, "DATE_SUB(NOW(), INTERVAL 1 DAY)")
    .replace(/datetime\('now',\s*'-18 hours'\)/gi, "DATE_SUB(NOW(), INTERVAL 18 HOUR)")
    .replace(/datetime\('now',\s*'-2 hours'\)/gi, "DATE_SUB(NOW(), INTERVAL 2 HOUR)")
    .replace(/date\('now',\s*'-7 days'\)/gi, "DATE_SUB(CURDATE(), INTERVAL 7 DAY)");

  try {
    const [result] = await pool.execute(cleanSql, params);
    return { 
      id: result.insertId, 
      changes: result.affectedRows 
    };
  } catch (error) {
    console.error("Error ejecutando dbRun:", cleanSql, params, error);
    throw error;
  }
}

async function dbGet(sql, params = []) {
  if (!pool) {
    throw new Error("Base de datos no inicializada. Llama a initDb primero.");
  }
  
  let cleanSql = sql
    .replace(/datetime\('now'/gi, 'NOW(')
    .replace(/date\('now'/gi, 'CURDATE(')
    .replace(/date\('now',\s*'-7 days'\)/gi, "DATE_SUB(CURDATE(), INTERVAL 7 DAY)");

  try {
    const [rows] = await pool.execute(cleanSql, params);
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.error("Error ejecutando dbGet:", cleanSql, params, error);
    throw error;
  }
}

async function dbAll(sql, params = []) {
  if (!pool) {
    throw new Error("Base de datos no inicializada. Llama a initDb primero.");
  }
  
  let cleanSql = sql
    .replace(/datetime\('now'/gi, 'NOW(')
    .replace(/date\('now'/gi, 'CURDATE(')
    .replace(/date\('now',\s*'-7 days'\)/gi, "DATE_SUB(CURDATE(), INTERVAL 7 DAY)");

  try {
    const [rows] = await pool.execute(cleanSql, params);
    return rows;
  } catch (error) {
    console.error("Error ejecutando dbAll:", cleanSql, params, error);
    throw error;
  }
}

// Initialize database and tables
async function initDb() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'garnier_hr';
  const port = parseInt(process.env.DB_PORT || '3306');

  console.log(`Conectando a MySQL en ${host}:${port} para validar base de datos...`);
  
  // 1. First connect without a database name to create database if not exists
  let connection;
  try {
    connection = await mysql.createConnection({ host, user, password, port });
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await connection.end();
    console.log(`Base de datos "${database}" asegurada.`);
  } catch (error) {
    console.error("\n=======================================================");
    console.error("  ERROR: No se pudo conectar al servidor MySQL.");
    console.error("  Por favor asegúrate de que el servicio esté activo");
    console.error("  y que tus credenciales en BACK-END/.env sean correctas.");
    console.error("=======================================================\n");
    throw error;
  }

  // 2. Create the connection pool with the specific database
  pool = mysql.createPool({
    host,
    user,
    password,
    database,
    port,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
  });

  // 3. Create tables using syntax compatible with MySQL
  
  // Documents Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS documents (
      id INT AUTO_INCREMENT PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      title VARCHAR(255) NOT NULL,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TINYINT DEFAULT 1, -- 1 = active, 0 = inactive
      size INT NOT NULL
    ) ENGINE=InnoDB
  `);

  // Document Chunks Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS document_chunks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      document_id INT NOT NULL,
      content TEXT NOT NULL,
      page_number INT NOT NULL,
      section_title VARCHAR(255),
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);

  // Queries Log Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS queries_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      document_sources TEXT, -- Stringified JSON
      was_resolved TINYINT NOT NULL,
      escalated TINYINT DEFAULT 0
    ) ENGINE=InnoDB
  `);

  // Unresolved Queries Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS unresolved_queries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      question VARCHAR(500) UNIQUE NOT NULL,
      status VARCHAR(50) DEFAULT 'pendiente',
      admin_response TEXT
    ) ENGINE=InnoDB
  `);

  // Frequent Questions Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS frequent_questions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      question VARCHAR(255) UNIQUE NOT NULL,
      count INT DEFAULT 1
    ) ENGINE=InnoDB
  `);

  // Settings Table (using backticks for 'key' since it's a MySQL reserved keyword)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      \`key\` VARCHAR(255) PRIMARY KEY,
      \`value\` TEXT NOT NULL
    ) ENGINE=InnoDB
  `);

  // Surveys Table (anonymous employee satisfaction surveys)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS surveys (
      id INT AUTO_INCREMENT PRIMARY KEY,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      responses JSON NOT NULL
    ) ENGINE=InnoDB
  `);

  // Seed initial data
  await seedInitialData();
}

async function seedInitialData() {
  try {
    // Seed default settings if not exists
    const geminiKeyExists = await dbGet("SELECT `key` FROM settings WHERE `key` = 'api_key_gemini'");
    if (!geminiKeyExists) {
      await dbRun("INSERT IGNORE INTO settings (`key`, `value`) VALUES ('api_key_gemini', '')");
    }
    const providerExists = await dbGet("SELECT `key` FROM settings WHERE `key` = 'ai_provider'");
    if (!providerExists) {
      await dbRun("INSERT IGNORE INTO settings (`key`, `value`) VALUES ('ai_provider', 'local')");
    }

    // Seed default frequent questions
    const initialFrequent = [
      { question: "¿Días de vacaciones al año?", count: 42 },
      { question: "¿Cómo solicitar permiso temporal?", count: 28 },
      { question: "¿Cuál es la política de teletrabajo?", count: 35 },
      { question: "¿Cómo es el proceso de inducción para nuevos empleados?", count: 18 },
      { question: "¿Qué beneficios adicionales ofrece Garnier?", count: 25 },
      { question: "¿Cómo reportar un incidente de seguridad?", count: 14 }
    ];

    for (const item of initialFrequent) {
      await dbRun("INSERT IGNORE INTO frequent_questions (question, count) VALUES (?, ?)", [item.question, item.count]);
    }

    // Seed some mock queries log if empty
    const logCount = await dbGet("SELECT count(*) as count FROM queries_log");
    if (logCount && logCount.count === 0) {
      await dbRun(`
        INSERT INTO queries_log (timestamp, question, answer, document_sources, was_resolved, escalated)
        VALUES 
        (DATE_SUB(NOW(), INTERVAL 2 DAY), '¿Cuántos días de vacaciones tengo?', 'Los funcionarios de Garnier tienen derecho a 12 días de vacaciones anuales remunerados tras completar su primer año laboral.', '[]', 1, 0),
        (DATE_SUB(NOW(), INTERVAL 1 DAY), '¿Cómo pido permiso para el médico?', 'Debes ingresar al portal de autoservicio Garnier, seleccionar Solicitudes > Permisos Médicos, adjuntar el comprobante oficial y enviar a aprobación de tu jefe inmediato.', '[]', 1, 0),
        (DATE_SUB(NOW(), INTERVAL 18 HOUR), '¿Cuáles son los beneficios de odontología?', 'No logré encontrar información detallada sobre beneficios odontológicos específicos en los reglamentos de salud corporativos actuales.', '[]', 0, 1),
        (DATE_SUB(NOW(), INTERVAL 2 HOUR), '¿Cuál es la política de teletrabajo?', 'La política de teletrabajo de Garnier contempla el modelo híbrido (3 días presencial, 2 días remoto) para puestos administrativos elegibles.', '[]', 1, 0)
      `);

      // Seed outstanding unresolved query
      await dbRun(`
        INSERT IGNORE INTO unresolved_queries (timestamp, question, status, admin_response)
        VALUES 
        (DATE_SUB(NOW(), INTERVAL 18 HOUR), '¿Cuáles son los beneficios de odontología?', 'pendiente', NULL)
      `);
    }

    console.log("Database initialized and seeded successfully in MySQL.");
  } catch (error) {
    console.error("Error seeding initial data in MySQL:", error);
  }
}

module.exports = {
  dbRun,
  dbGet,
  dbAll,
  initDb
};
