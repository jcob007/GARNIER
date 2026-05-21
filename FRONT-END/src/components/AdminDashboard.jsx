import { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, Database, ShieldAlert, MessageSquare, 
  CheckCircle, Clock, Users, UploadCloud, FileText, Trash2, Power
} from 'lucide-react';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [unresolved, setUnresolved] = useState([]);
  
  // Doc Upload
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  
  const loadStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      setDocuments(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadUnresolved = async () => {
    try {
      const res = await fetch('/api/unresolved');
      const data = await res.json();
      setUnresolved(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (activeTab === 'dashboard') loadStats();
    if (activeTab === 'documents') loadDocuments();
    if (activeTab === 'escalations') loadUnresolved();
  }, [activeTab]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('pdf', file);

    try {
      await fetch('/api/documents', {
        method: 'POST',
        body: formData
      });
      loadDocuments();
    } catch (err) {
      console.error(err);
      alert('Error al subir el documento');
    } finally {
      setUploading(false);
      if(fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleDocStatus = async (id, currentStatus) => {
    try {
      await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: currentStatus === 1 ? 0 : 1 })
      });
      loadDocuments();
    } catch(err) {
      console.error(err);
    }
  };

  const handleDeleteDoc = async (id) => {
    if (!confirm('¿Seguro que deseas borrar este documento?')) return;
    try {
      await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      loadDocuments();
    } catch(err) {
      console.error(err);
    }
  };
  
  const handleRespondEscalation = async (id) => {
    const response = prompt('Ingresa la respuesta de RH:');
    if(!response) return;
    
    try {
      await fetch(`/api/unresolved/${id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response })
      });
      loadUnresolved();
    } catch(err) {
      console.error(err);
    }
  };

  const escalationsCount = unresolved.filter(u => u.status === 'pendiente').length;

  return (
    <div className="admin-layout">
      <div className="admin-header">
        <div className="admin-title-area">
          <h2>Panel de Administración RAG</h2>
          <p>Monitoreo del sistema, analíticas y gestión de conocimiento documental</p>
        </div>
        <div className="admin-tabs">
          <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}><BarChart3 size={14}/> Dashboard</button>
          <button className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}><Database size={14}/> Documentos</button>
          <button className={`tab-btn ${activeTab === 'escalations' ? 'active' : ''}`} onClick={() => setActiveTab('escalations')}>
            <ShieldAlert size={14}/> Casos Escalados <span className={`badge-count ${escalationsCount === 0 ? 'hidden' : ''}`}>{escalationsCount}</span>
          </button>
        </div>
      </div>
      
      <div className="admin-tabs-content">
        {/* Dashboard Tab */}
        <div className={`tab-panel ${activeTab === 'dashboard' ? 'active' : ''}`}>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-header"><span className="metric-title">Consultas Totales</span><MessageSquare className="metric-icon col-blue" size={18} /></div>
              <div className="metric-value">{stats?.metrics?.totalQueries || 0}</div>
              <div className="metric-footer">Total histórico</div>
            </div>
            <div className="metric-card">
              <div className="metric-header"><span className="metric-title">Tasa de Resolución</span><CheckCircle className="metric-icon col-green" size={18} /></div>
              <div className="metric-value">{stats?.metrics?.resolvedRate || 0}%</div>
              <div className="metric-footer">Casos resueltos por RAG</div>
            </div>
            <div className="metric-card">
              <div className="metric-header"><span className="metric-title">Documentos Activos</span><Database className="metric-icon col-gold" size={18} /></div>
              <div className="metric-value">{stats?.metrics?.totalDocuments || 0}</div>
              <div className="metric-footer">En base de conocimiento</div>
            </div>
            <div className="metric-card">
              <div className="metric-header"><span className="metric-title">Casos Pendientes</span><Users className="metric-icon col-orange" size={18} /></div>
              <div className="metric-value">{stats?.metrics?.pendingEscalations || 0}</div>
              <div className="metric-footer">Requieren atención humana</div>
            </div>
          </div>
          
          <div className="analytics-container">
            <div className="analytics-card flex-2">
              <div className="card-header">
                <h3>Temas más consultados</h3>
                <p>Top de categorías históricas</p>
              </div>
              {stats?.frequent?.map((item, idx) => (
                 <div className="freq-item" key={idx}>
                   <div className="freq-question"><span>{item.question}</span> <span className="freq-count">{item.count}</span></div>
                   <div className="freq-bar-track"><div className="freq-bar-fill" style={{width: `${Math.min((item.count / (stats.metrics.totalQueries || 1)) * 100, 100)}%`}}></div></div>
                 </div>
              ))}
              {(!stats?.frequent || stats.frequent.length === 0) && <p style={{fontSize:'12px', color:'var(--color-text-muted)'}}>No hay datos suficientes.</p>}
            </div>
            
            <div className="analytics-card flex-3">
              <div className="card-header">
                <h3>Consultas Recientes</h3>
                <p>Últimas interacciones del sistema</p>
              </div>
              <div className="table-container">
                <table className="recent-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Consulta</th>
                      <th>Fecha</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats?.recentQueries?.map(q => (
                      <tr key={q.id}>
                        <td>#{q.id}</td>
                        <td title={q.question}>{q.question.substring(0, 40)}{q.question.length > 40 ? '...' : ''}</td>
                        <td>{new Date(q.timestamp).toLocaleString()}</td>
                        <td>
                          {q.escalated ? <span className="badge-status badge-escalated">Escalado</span> : 
                           q.was_resolved ? <span className="badge-status badge-resolved">Resuelto</span> : 
                           <span className="badge-status badge-escalated">No resuelto</span>}
                        </td>
                      </tr>
                    ))}
                    {(!stats?.recentQueries || stats.recentQueries.length === 0) && <tr><td colSpan="4" style={{textAlign:'center'}}>No hay consultas recientes.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Documents Tab */}
        <div className={`tab-panel ${activeTab === 'documents' ? 'active' : ''}`}>
          <div className="docs-management-layout">
            <div className="upload-sidebar">
              <div className="upload-card">
                <h3>Subir Documento</h3>
                <p className="card-desc">Sube políticas, manuales o lineamientos en formato PDF para entrenar al asistente.</p>
                
                <div className="drop-zone" onClick={() => fileInputRef.current?.click()}>
                  <UploadCloud className="drop-icon" />
                  <span className="drop-text">Haz clic o arrastra un PDF aquí</span>
                  <button className="btn-select-file" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>Seleccionar Archivo</button>
                  <input type="file" accept="application/pdf" ref={fileInputRef} onChange={handleFileUpload} style={{display:'none'}} />
                </div>
                
                {uploading && (
                  <div className="upload-status">
                    <div className="spinner"></div> Indexando documento...
                  </div>
                )}
              </div>
            </div>
            <div className="docs-list-container">
              <div className="table-container" style={{height: '100%', overflowY: 'auto'}}>
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Documento</th>
                      <th>Subido el</th>
                      <th>Fragmentos</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map(doc => (
                      <tr key={doc.id}>
                        <td><div style={{display:'flex', alignItems:'center', gap:'8px'}}><FileText size={14} className="col-blue" /> <strong>{doc.original_title}</strong></div></td>
                        <td>{new Date(doc.uploaded_at).toLocaleDateString()}</td>
                        <td>{doc.chunk_count}</td>
                        <td>
                           <span style={{color: doc.status === 1 ? 'var(--color-emerald-light)' : 'var(--color-text-muted)', fontWeight: 'bold', fontSize: '11px'}}>
                             {doc.status === 1 ? 'ACTIVO' : 'INACTIVO'}
                           </span>
                        </td>
                        <td>
                          <div style={{display:'flex', gap:'8px'}}>
                            <button onClick={() => handleToggleDocStatus(doc.id, doc.status)} style={{background:'none', border:'none', cursor:'pointer', color: doc.status === 1 ? 'var(--color-orange)' : 'var(--color-emerald-light)'}} title={doc.status === 1 ? 'Desactivar' : 'Activar'}>
                              <Power size={16} />
                            </button>
                            <button onClick={() => handleDeleteDoc(doc.id)} style={{background:'none', border:'none', cursor:'pointer', color:'var(--color-red)'}} title="Eliminar">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {documents.length === 0 && <tr><td colSpan="5" style={{textAlign:'center', padding: '20px'}}>No hay documentos cargados.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Escalations Tab */}
        <div className={`tab-panel ${activeTab === 'escalations' ? 'active' : ''}`}>
           <div style={{marginBottom: '16px'}}>
             <h3 style={{fontFamily: 'var(--font-primary)', fontSize: '15px', fontWeight: '700', marginBottom: '3px'}}>Casos que requieren atención humana</h3>
             <p style={{fontSize: '12px', color: 'var(--color-text-muted)'}}>Consultas que el RAG no pudo resolver y fueron escaladas a RH.</p>
           </div>
           <div className="table-container">
             <table className="recent-table">
               <thead>
                 <tr>
                   <th>ID</th>
                   <th>Pregunta del empleado</th>
                   <th>Fecha de Escalación</th>
                   <th>Estado</th>
                   <th>Respuesta HR</th>
                   <th>Acción</th>
                 </tr>
               </thead>
               <tbody>
                 {unresolved.map(u => (
                   <tr key={u.id}>
                     <td>#{u.id}</td>
                     <td>{u.question}</td>
                     <td>{new Date(u.timestamp).toLocaleString()}</td>
                     <td>
                       {u.status === 'pendiente' ? 
                         <span className="badge-status badge-escalated">Pendiente</span> : 
                         <span className="badge-status badge-resolved">Respondida</span>
                       }
                     </td>
                     <td>{u.admin_response ? u.admin_response : <em style={{color:'var(--color-text-muted)'}}>Esperando respuesta...</em>}</td>
                     <td>
                        {u.status === 'pendiente' && (
                          <button 
                            className="btn-select-file" 
                            style={{padding: '4px 10px'}}
                            onClick={() => handleRespondEscalation(u.id)}>
                            Responder
                          </button>
                        )}
                     </td>
                   </tr>
                 ))}
                 {unresolved.length === 0 && <tr><td colSpan="6" style={{textAlign:'center', padding: '20px'}}>No hay casos escalados.</td></tr>}
               </tbody>
             </table>
           </div>
        </div>
      </div>
    </div>
  );
}
