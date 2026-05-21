import { useState } from 'react';
import { surveyQuestions } from '../data/surveyQuestions';
import { Send, CheckCircle } from 'lucide-react';
import '../Survey.css';

export default function SurveyView() {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [submitError, setSubmitError] = useState('');

  const handleChoiceChange = (id, value) => {
    setAnswers(prev => ({ ...prev, [id]: value }));
  };

  const handleMultiTextChange = (id, index, value) => {
    setAnswers(prev => {
      const currentArr = prev[id] || [];
      const newArr = [...currentArr];
      newArr[index] = value;
      return { ...prev, [id]: newArr };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    try {
      const response = await fetch('/api/survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responses: answers })
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitted(true);
      } else {
        setSubmitError(data.error || 'Error al enviar la encuesta.');
      }
    } catch (err) {
      setSubmitError('No se pudo conectar al servidor. Verifica que el backend esté corriendo.');
    }
  };

  if (submitted) {
    return (
      <div className="survey-container" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%'}}>
        <div className="survey-success-card">
          <CheckCircle size={64} className="col-green" style={{marginBottom: '20px'}} />
          <h2>¡Muchas gracias!</h2>
          <p>Tus respuestas han sido registradas confidencialmente.</p>
          <button className="btn-submit-upload" onClick={() => { setAnswers({}); setSubmitted(false); }} style={{marginTop: '20px', width: 'auto', padding: '10px 24px'}}>
            Hacer otra encuesta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="survey-container">
      <div className="survey-header-card">
        <h2>Encuesta de Clima Organizacional y Satisfacción</h2>
        <p><strong>¡Estimados (as) colaboradores(as)!</strong></p>
        <p>
          El propósito de esta encuesta es determinar su nivel de satisfacción en la empresa y encontrar las áreas de oportunidad que nos permitan mejorar el ambiente de trabajo en Garnier & Garnier.
        </p>
        <p>
          Los cuestionarios son personales, totalmente confidenciales y anónimos, por lo que le solicitamos brindar las respuestas de la manera más honesta posible.
        </p>
        <div className="survey-instructions">
          <h4>Instrucciones:</h4>
          <ul>
            <li>Lea cuidadosamente cada pregunta.</li>
            <li>No deje ninguna pregunta en blanco.</li>
            <li>Las preguntas con <strong>escala de valoración</strong> van del <strong>1 al 10</strong> (1: Más baja ☹️, 10: Más alta 😊).</li>
            <li>No hay respuestas "correctas" o "incorrectas".</li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="survey-form">
        {surveyQuestions.map((q, index) => (
          <div key={q.id} className="survey-question-card">
            <h4 className="question-title"><span className="question-number">{index + 1}.</span> {q.text}</h4>
            
            {q.type === 'choice' && (
              <div className="radio-group">
                {q.options.map(opt => (
                  <label key={opt} className="radio-label">
                    <input 
                      type="radio" 
                      name={q.id} 
                      value={opt} 
                      checked={answers[q.id] === opt}
                      onChange={() => handleChoiceChange(q.id, opt)}
                      required
                    />
                    <span className="radio-custom"></span>
                    {opt}
                  </label>
                ))}
              </div>
            )}

            {q.type === 'scale' && (
              <div className="scale-group">
                <span className="scale-label min">1 (Malo)</span>
                <div className="scale-options">
                  {[1,2,3,4,5,6,7,8,9,10].map(num => (
                    <label key={num} className="scale-item">
                      <input 
                        type="radio" 
                        name={q.id} 
                        value={num} 
                        checked={answers[q.id] === String(num)}
                        onChange={() => handleChoiceChange(q.id, String(num))}
                        required
                      />
                      <div className="scale-number">{num}</div>
                    </label>
                  ))}
                </div>
                <span className="scale-label max">10 (Excelente)</span>
              </div>
            )}

            {q.type === 'textarea' && (
              <textarea 
                className="survey-textarea" 
                placeholder="Escribe tu respuesta aquí..."
                value={answers[q.id] || ''}
                onChange={(e) => handleChoiceChange(q.id, e.target.value)}
                required
              />
            )}

            {q.type === 'text' && (
              <input 
                type="text"
                className="survey-input" 
                placeholder="Escribe tu respuesta aquí..."
                value={answers[q.id] || ''}
                onChange={(e) => handleChoiceChange(q.id, e.target.value)}
                required
              />
            )}

            {q.type === 'multi-text' && (
              <div className="multi-text-group">
                {Array.from({ length: q.count }).map((_, i) => (
                  <div key={i} className="multi-text-item">
                    <span>{i + 1}.</span>
                    <input 
                      type="text" 
                      className="survey-input"
                      value={answers[q.id]?.[i] || ''}
                      onChange={(e) => handleMultiTextChange(q.id, i, e.target.value)}
                      required
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="survey-footer">
          <button type="submit" className="btn-submit-survey">
            <Send size={18} /> Enviar Encuesta Anónima
          </button>
        </div>
      </form>
    </div>
  );
}
