import { useState, useRef, useEffect } from 'react';
import { Bot, Database, Send, FileText, Plus } from 'lucide-react';

export default function ChatView() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Hola, soy tu asistente RAG de RRHH. ¿En qué puedo ayudarte hoy?',
      sources: []
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userText = input.trim();
    setInput('');
    
    // Add user message
    const newMsg = { id: Date.now(), sender: 'user', text: userText };
    setMessages(prev => [...prev, newMsg]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userText })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: 'bot',
          text: data.answer,
          sources: data.sources || []
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: 'bot',
          text: `Error: ${data.error || 'Hubo un problema al conectar con el servidor.'}`,
          sources: []
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: 'Error de red. Asegúrate de que el servidor esté corriendo.',
        sources: []
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="chat-layout">
      <div className="chat-sidebar">
        <div className="chat-sidebar-header">
          <h3>Historial</h3>
          <button className="btn-new-chat" onClick={() => setMessages([messages[0]])}>
            <Plus size={12} /> Nuevo
          </button>
        </div>
        <div className="history-list">
          <div className="history-item active">
            <div className="history-title">Sesión Actual</div>
            <div className="history-date">Ahora</div>
          </div>
        </div>
      </div>
      
      <div className="chat-window">
        <div className="chat-header">
          <div>
            <h2>Asistente HR</h2>
            <span className="status-online"><span className="dot"></span> En línea</span>
          </div>
          <div className="header-actions">
            <span className="badge-rag"><Database size={11} /> RAG Activo</span>
          </div>
        </div>
        
        <div className="message-feed">
          {messages.map(msg => (
            <div key={msg.id} className={`message ${msg.sender === 'bot' ? 'message-bot' : 'message-user'}`}>
              {msg.sender === 'bot' && <div className="bot-avatar"><Bot size={16} /></div>}
              <div className="message-bubble">
                <p>{msg.text}</p>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="sources-container">
                    <div className="sources-title">Fuentes consultadas:</div>
                    <div className="source-cards">
                      {msg.sources.map((src, i) => (
                        <span key={i} className="source-card">
                          <FileText size={11} /> {src}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="typing-indicator-container">
               <div className="typing-bubble">
                 <div className="dot-bounce"></div>
                 <div className="dot-bounce"></div>
                 <div className="dot-bounce"></div>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <div className="chat-footer-controls">
          <div className="quick-queries-container">
            <div className="quick-title">Consultas sugeridas:</div>
            <div className="quick-tags">
              <button className="quick-tag-btn" onClick={() => setInput("Pedir vacaciones")}>Pedir vacaciones</button>
              <button className="quick-tag-btn" onClick={() => setInput("Días feriados")}>Días feriados</button>
              <button className="quick-tag-btn" onClick={() => setInput("Seguro médico")}>Seguro médico</button>
            </div>
          </div>
          <div className="chat-input-form" style={{ marginTop: '14px' }}>
            <input 
              type="text" 
              placeholder="Escribe tu consulta aquí..." 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button className="btn-send-message" disabled={!input.trim() || isLoading} onClick={handleSend}>
              <Send size={15} />
            </button>
          </div>
          <span className="footer-legal">La información proporcionada es confidencial y para uso interno.</span>
        </div>
      </div>
    </div>
  );
}
