import { useState } from 'react';
import { MessageSquare, Settings, ClipboardList } from 'lucide-react';
import ChatView from './components/ChatView';
import AdminDashboard from './components/AdminDashboard';
import SurveyView from './components/SurveyView';

function App() {
  const [activeView, setActiveView] = useState('chat'); // 'chat' or 'admin'

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand-logo">
            <div className="logo-accent"></div>
            <div className="brand-name">GARNIER</div>
          </div>
          <span className="app-subtitle">HR Assistant</span>
        </div>
        
        <div className="sidebar-nav">
          <button 
            className={`nav-btn ${activeView === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveView('chat')}
          >
            <MessageSquare size={16} /> Asistente
          </button>
          <button 
            className={`nav-btn ${activeView === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveView('admin')}
          >
            <Settings size={16} /> Panel Admin
          </button>
          <button 
            className={`nav-btn ${activeView === 'survey' ? 'active' : ''}`}
            onClick={() => setActiveView('survey')}
          >
            <ClipboardList size={16} /> Encuesta
          </button>
        </div>
        
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="avatar">JP</div>
            <div className="profile-info">
              <span className="user-name">Juan Pérez</span>
              <span className="user-role">Empleado</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className={`app-view ${activeView === 'chat' ? 'active' : ''}`}>
          <ChatView />
        </div>
        <div className={`app-view ${activeView === 'admin' ? 'active' : ''}`}>
          <AdminDashboard />
        </div>
        <div className={`app-view ${activeView === 'survey' ? 'active' : ''}`}>
          <SurveyView />
        </div>
      </main>
    </div>
  );
}

export default App;
