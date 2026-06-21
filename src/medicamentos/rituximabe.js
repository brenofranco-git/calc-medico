export const rituximabe = {
  id: "rtx_003",
  nome: "Rituximabe",
  nome_comercial: "MabThera",
  apresentacao: 500, // Frasco de 500mg
  via: "intravenosa",
  pode_fracionar: false,
  
  // Regras de dose (Fixa ou Superfície Corporal)
  regras: {
    dose_padrao_fixa: 1000, // Dose comum de indução
    dose_min_mg: 375,
    dose_max_mg: 2000,
    dose_maxima_mg: 2000,
  },

  // Dados específicos IV
  detalhes_iv: {
    diluente: "Soro Fisiológico 0,9%",
    volume: "500ml", 
    infusao: "Iniciar a 50ml/h. Aumentar 50ml/h a cada 30min se tolerado. Máximo 400ml/h.",
    pre_medicacao: "Metilprednisolona 100mg IV + Dipirona 1g IV + Anti-histamínico VO/IV (30min antes)"
  },

  texto_renal: "Não é necessário ajuste de dose na insuficiência renal.",
  texto_efeitos: "Reações infusionais (febre, calafrios, hipotensão), risco de infecções.",
  texto_vacinacao: "Vacinas de vírus vivo contraindicadas. Resposta vacinal reduzida por 6 meses.",
  
  vigilancia: [
    { exame: "Sorologias (Hep B/C, HIV)", frequencia: "Pré-tratamento (Obrigatório)" },
    { exame: "Imunoglobulinas", frequencia: "Pré-tratamento e cada 6 meses" },
    { exame: "Hemograma + CD19", frequencia: "3 a 6 meses após infusão" }
  ]
};