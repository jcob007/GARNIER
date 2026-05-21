export const LIKERT_AGREE = [
  "Totalmente en desacuerdo",
  "En desacuerdo",
  "Indiferente",
  "De acuerdo",
  "Totalmente de acuerdo",
  "No aplica"
];

export const LIKERT_GROWTH = [
  "Muy bajo",
  "Bajo",
  "Regular",
  "Alto",
  "Muy alto",
  "No aplica"
];

export const LIKERT_FREQ = [
  "Nunca",
  "Rara vez",
  "A veces",
  "Normalmente",
  "Casi siempre",
  "Siempre"
];

export const LIKERT_FREQ_2 = [
  "Nunca",
  "Casi nunca",
  "Algunas veces",
  "Casi siempre",
  "Siempre",
  "No aplica"
];

export const LIKERT_FREQ_3 = [
  "Nunca",
  "Pocas veces",
  "Algunas Veces",
  "Casi siempre",
  "Siempre",
  "No aplica"
];

export const KNOWLEDGE_LEVELS = [
  "No la conozco",
  "Confuso",
  "Algo enterado (a), pero no comprendo",
  "Algo enterado (a) y comprendo",
  "Enterado (a) y comprendo",
  "No aplica"
];

export const surveyQuestions = [
  {
    id: "q1",
    type: "choice",
    text: "Estoy enterado y comprendo la MISIÓN y VISIÓN de GGDI",
    options: KNOWLEDGE_LEVELS
  },
  { id: "q2", type: "choice", text: "¿La dirección de la empresa manifiesta sus objetivos de tal forma que se crea un sentido de identidad entre sus miembros?", options: LIKERT_AGREE },
  { id: "q3", type: "choice", text: "¿Considero que las personas en rol de gerencia planifican cuidadosamente antes de tomar una acción?", options: LIKERT_AGREE },
  { id: "q4", type: "choice", text: "¿Estoy enterado de los proyectos estratégicos en los que trabaja GGDI?", options: KNOWLEDGE_LEVELS },
  { id: "q5", type: "choice", text: "En GGDI se valoran las nuevas formas de hacer las cosas", options: LIKERT_AGREE },
  { id: "q6", type: "choice", text: "Las personas en rol de gerencia reaccionan de manera positiva ante nuestras nuevas ideas", options: LIKERT_AGREE },
  { id: "q7", type: "choice", text: "En mi departamento, las ideas se apoyan, es decir se atienden, discuten y aprueban", options: LIKERT_AGREE },
  { id: "q8", type: "choice", text: "En mi departamento, se estimula a las personas para que resuelvan problemas", options: LIKERT_AGREE },
  { id: "q9", type: "choice", text: "En mi departamento se acepta el riesgo y el fracaso de proyectos innovadores", options: LIKERT_AGREE },
  
  { id: "q10", type: "scale", text: "GGDI se caracteriza por ser una empresa enfocada en generar resultados de alto nivel" },
  { id: "q11", type: "scale", text: "GGDI reacciona rápidamente ante los cambios de sus competidores" },
  { id: "q12", type: "scale", text: "Se nos brindan los suficientes recursos para emprender proyectos innovadores" },
  { id: "q13", type: "scale", text: "GGDI motiva a las personas a incrementar constantemente la calidad del servicio que se ofrece a nuestros (as) clientes" },
  
  { id: "q14", type: "choice", text: "Tengo definidas claramente las funciones y responsabilidades de mi puesto", options: LIKERT_AGREE },
  { id: "q15", type: "choice", text: "Entiendo como el trabajo que desarrollo se relaciona con los objetivos de la organización", options: LIKERT_AGREE },
  { id: "q16", type: "choice", text: "Siento que mi participación hace una diferencia en la organización", options: LIKERT_AGREE },
  { id: "q17", type: "choice", text: "¿Considera que sus opiniones son tomadas en cuenta en su trabajo?", options: LIKERT_AGREE },
  { id: "q18", type: "choice", text: "En mi trabajo tengo que hacer un esfuerzo adicional y retador para desempeñar mis funciones", options: LIKERT_AGREE },
  { id: "q19", type: "choice", text: "Tengo la flexibilidad de cómo hacer mi trabajo siempre y cuando llegue a los mejores resultados", options: LIKERT_AGREE },
  
  { id: "q20", type: "scale", text: "Mi trabajo tiene un significado especial; para mí este no es 'solo un trabajo'" },
  { id: "q21", type: "scale", text: "¿Qué tan seguido te sientes estresado en el trabajo?" },
  
  { id: "q22", type: "choice", text: "¿Siente usted que la organización valora su trabajo?", options: LIKERT_AGREE },
  { id: "q23", type: "choice", text: "¿Se reconoce el esfuerzo y aportaciones al logro de los objetivos y metas de la organización?", options: LIKERT_AGREE },
  { id: "q24", type: "choice", text: "En el último año se ha evaluado mi desempeño con criterios claros y objetivos", options: LIKERT_AGREE },
  
  { id: "q25", type: "scale", text: "¿El trabajo que realiza lo hace sentir retado y motivado?" },
  { id: "q26", type: "scale", text: "¿Considera que tiene oportunidades de crecimiento en la organización?" },
  
  { id: "q27", type: "choice", text: "Desde que ingresé a GGDI mi crecimiento personal y profesional ha sido", options: LIKERT_GROWTH },
  { id: "q28", type: "choice", text: "Desde que ingresé a GGDI mi crecimiento integral considerando el salario, servicios y beneficios ha sido.", options: LIKERT_GROWTH },
  { id: "q29", type: "choice", text: "Estoy orgulloso de decirle a otros que trabajo aquí", options: LIKERT_AGREE },
  { id: "q30", type: "choice", text: "La seguridad que tengo de conservar mi trabajo en GGDI es.", options: LIKERT_GROWTH },
  
  { id: "q31", type: "scale", text: "Mi compromiso para cumplir las metas de la organización es." },
  { id: "q32", type: "scale", text: "Deseo trabajar aquí por un largo tiempo" },
  { id: "q33", type: "scale", text: "Recomiendo los proyectos desarrollados por GGDI entre familiares, amigos (as) y conocidos (as)" },
  { id: "q34", type: "scale", text: "¿Recomendaría a un amigo (a) y/o familiar trabajar en GGDI?" },
  { id: "q35", type: "scale", text: "¿Qué tan probable es que busques otro trabajo fuera de la empresa?" },
  { id: "q36", type: "scale", text: "¿El paquete de compensación (salario y beneficios) que me brinda GGDI es?" },
  
  { id: "q37", type: "choice", text: "¿Recibo un salario justo por el trabajo que realizo?", options: LIKERT_AGREE },
  { id: "q38", type: "choice", text: "¿Cree usted que una gama de beneficios diferentes a los que recibe actualmente podría mejorar su Calidad de Vida Laboral?", options: LIKERT_AGREE },
  
  { id: "q39", type: "text", text: "¿Qué beneficios que ofrece el mercado para posiciones iguales o similares a la suya le gustaría tener?" },
  
  { id: "q40", type: "choice", text: "Las indicaciones o instrucciones que me brinda mi jefatura son claras y oportunas.", options: LIKERT_AGREE },
  { id: "q41", type: "choice", text: "¿Mi jefatura garantiza que tengamos las metas de trabajo individuales y grupales claramente establecidas?", options: LIKERT_AGREE },
  { id: "q42", type: "choice", text: "Mi jefatura toma en cuenta las ideas y/o sugerencias que hago", options: LIKERT_FREQ },
  { id: "q43", type: "choice", text: "¿Mi jefatura garantiza que tengas las herramientas necesarias para realizar mi trabajo?", options: LIKERT_AGREE },
  { id: "q44", type: "choice", text: "¿Existe una buena comunicación con mi jefatura?", options: LIKERT_FREQ },
  { id: "q45", type: "choice", text: "¿Es fácil hablar con mi jefatura cuando surgen problemas en el trabajo?", options: LIKERT_AGREE },
  { id: "q46", type: "choice", text: "¿Puedo expresarle a mi jefatura diferentes puntos de vista que tenga con relación a mi trabajo?", options: LIKERT_AGREE },
  { id: "q47", type: "choice", text: "¿Mi jefatura me retroalimenta sobre mi desempeño tanto positiva, así como negativamente?", options: LIKERT_AGREE },
  { id: "q48", type: "choice", text: "Mi jefatura y yo acordamos las expectativas sobre mi desempeño", options: LIKERT_AGREE },
  
  { id: "q49", type: "scale", text: "Las palabras de mi jefatura coinciden con sus acciones" },
  { id: "q50", type: "scale", text: "Mi jefatura cumple sus promesas" },
  { id: "q51", type: "scale", text: "¿Mi jefatura escucha lo que dice su personal?" },
  { id: "q52", type: "scale", text: "Mi jefatura demuestra un interés sincero en mi como persona, no sólo como colaborador" },
  
  { id: "q53", type: "choice", text: "La comunicación formal, como: políticas, procedimientos, comunicados y resultados de la empresa, es adecuada y suficiente", options: LIKERT_AGREE },
  { id: "q54", type: "choice", text: "En GGDI les interesa conocer la opinión o formas de pensar de su personal (encuestas, reuniones de trabajo, etc.)", options: LIKERT_AGREE },
  { id: "q55", type: "choice", text: "¿Cuándo se dan cambios importantes se le comunica al personal oportunamente?", options: LIKERT_AGREE },
  { id: "q56", type: "choice", text: "¿Con qué frecuencia recibo la comunicación por medios informales como chismes y rumores?", options: LIKERT_FREQ_2 },
  
  { id: "q57", type: "choice", text: "La capacitación es equitativa para todo el personal", options: ["NO", "SI", "No aplica"] },
  { id: "q58", type: "choice", text: "Ha recibido algún proceso de formación y/o capacitación en el último año.", options: ["NO", "SI"] },
  { id: "q59", type: "choice", text: "Si usted ha recibido capacitación considera que se les ha dado seguimiento a los resultados esperados con la capacitación", options: LIKERT_FREQ_3 },
  { id: "q60", type: "choice", text: "Las herramientas y el equipo informático con que cuento es el adecuado para el desarrollo de mi trabajo", options: LIKERT_AGREE },
  { id: "q61", type: "choice", text: "Para la realización de mi trabajo los niveles de ruido, temperatura, iluminación y ventilación son adecuados.", options: LIKERT_AGREE },
  { id: "q62", type: "choice", text: "Si usted realiza teletrabajo, cuenta con un espacio adecuado y con las herramientas necesarias para desempeñar sus tareas.", options: ["SI", "NO", "No aplica"] },
  { id: "q63", type: "choice", text: "El cuidado, mantenimiento e higiene de mi área de trabajo es", options: ["Muy mala", "Mala", "Regular", "Buena", "Muy buena", "No aplica"] },
  { id: "q64", type: "choice", text: "Existe colaboración por parte de las personas en la empresa", options: LIKERT_AGREE },
  { id: "q65", type: "choice", text: "Esta empresa me permite ser autentico (ser yo mismo)", options: LIKERT_AGREE },
  
  { id: "q66", type: "scale", text: "Este es un lugar amigable para trabajar" },
  { id: "q67", type: "scale", text: "Me tratan bien independientemente de mi posición en la empresa" },
  { id: "q68", type: "scale", text: "En GGDI el ambiente de trabajo es justo, igualitario y sin discriminaciones" },
  
  { id: "q69", type: "choice", text: "En mi contratación lo más importante fueron mis conocimientos y habilidades más que características personales como género, orientación sexual, etnia, edad, etc.", options: LIKERT_AGREE },
  { id: "q70", type: "choice", text: "En mi departamento he sido víctima de acoso o maltrato (por sexo, orientación sexual, etnia, edad, etc.)", options: LIKERT_FREQ_2 },
  { id: "q71", type: "choice", text: "En mi departamento he presenciado que alguna persona haya sido victima de acoso o maltrato  (por genero, orientación sexual, etnia, edad, etc.)", options: LIKERT_FREQ_2 },
  { id: "q72", type: "choice", text: "Mi trabajo me permite desarrollarme profesionalmente sin descuidar mi vida personal y/o familiar", options: LIKERT_AGREE },
  { id: "q73", type: "choice", text: "Cuando tengo necesidad de atender asuntos familiares mi jefatura me da las facilidades para atenderlos.", options: LIKERT_AGREE },
  { id: "q74", type: "choice", text: "Conoce bien la política de empresa familiarmente responsable.", options: KNOWLEDGE_LEVELS },
  { id: "q75", type: "choice", text: "¿La cantidad de trabajo diario me permite cumplir con el horario habitual de trabajo?", options: LIKERT_AGREE },
  
  { id: "q76", type: "scale", text: "GGDI vive realmente su filosofía de ser una empresa familiarmente responsable promoviendo prácticas que permiten a las personas conseguir un adecuado balance de vida/trabajo" },
  
  { id: "q77", type: "choice", text: "Selecciones la opción que mejor describe la cultura de la compañía de acuerdo con su experiencia como colaborador (a) (Solo puede seleccionar una opción).", options: [
    "La empresa es como una gran familia. La gente comparte mucho con los demás. La gerencia se puede considerar como ejemplo de buen tutor, consejero, padre de todos los que están dentro de la gran familia que es la empresa.",
    "El estilo de dirección se caracteriza por promover el trabajo en equipo, el consenso y la participación. Los valores compartidos por el personal son la lealtad, el compromiso con la empresa y la confianza mutua.",
    "La empresa es una entidad muy dinámica y emprendedora. La gente está dispuesta a apostar por sus ideas y asumir riesgos. La Gerencia se puede considerar como un ejemplo de emprendedor nato, innovador y tomador de riesgos.",
    "Los valores compartidos por el personal son el compromiso con la innovación y el cambio continuo. El éxito se basa en el desarrollo de productos únicos y novedosos. Ser líder en productos e innovación.",
    "La empresa es una entidad muy jerarquizada, formalizada y estructurada. Para cualquier actividad existen procedimientos y normas previamente definidas. La gerencia defiende la eficiencia.",
    "El estilo de dirección se caracteriza por promover la seguridad en el empleo, la permanencia en el puesto y la existencia de poca incertidumbre.",
    "La empresa es una entidad orientada a resultados. Las personas son muy competitivas y enfocadas fundamentalmente a conseguir los objetivos. La gerencia promueve la competitividad agresiva."
  ] },
  
  { id: "q78", type: "textarea", text: "¿Cómo te sientes trabajando con nosotros?" },
  { id: "q79", type: "multi-text", text: "¿Cuáles cree usted que son las tres (3) principales barreras/trabas/dificultades para que mejoremos de forma importante nuestro trabajo, la imagen que tienen nuestros clientes de nosotros y nuestra capacidad de ser competitivos?", count: 3 },
  { id: "q80", type: "multi-text", text: "Anote 3 palabras que describen a GGDI", count: 3 },
  { id: "q81", type: "textarea", text: "¿Cuáles considera usted qué son sus necesidades de trabajo insatisfechas?" },
  { id: "q82", type: "textarea", text: "¿Qué consideras qué es lo más importante que se debería promover en la organización y que no esta sucediendo, para que la empresa sea un gran lugar para trabajar?" },
  { id: "q83", type: "textarea", text: "¿Qué lo hace sentir orgulloso de trabajar en la organización?" }
];
