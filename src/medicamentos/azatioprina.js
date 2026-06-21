export const azatioprina = {
  id: "aza_001",
  nome: "Azatioprina",
  nome_comercial: "Imuran",
  apresentacao: 50,
  via: "oral",
  pode_fracionar: false, // Comprimidos revestidos não devem ser partidos
  regras: {
    dose_padrao_kg: 2, // Dose usual manutenção 2-3 mg/kg
    dose_min_kg: 1, // Limite inferior usual
    dose_max_kg: 3,
    dose_maxima_mg: 200, // Teto usual de 150-200mg/dia
  },
  texto_renal: "ClCr 10-50: 75% da dose (q36h). ClCr <10: 50% da dose (q48h). Risco de mielotoxicidade severa no acúmulo.",
  texto_efeitos: "Mielossupressão (leucopenia, trombocitopenia), hepatotoxicidade, náusea/vômitos e risco aumentado de malignidade (pele/linfoma).",
  texto_vacinacao: "Vacinas de vírus vivos são contraindicadas durante e até 3 meses após o tratamento.",
  vigilancia: [
    { exame: "Hemograma + TGO/TGP", frequencia: "Semanal (sem 0-8)" },
    { exame: "Hemograma + TGO/TGP", frequencia: "Quinzenal (sem 9-12)" },
    { exame: "Hemograma + TGO/TGP", frequencia: "Mensal/Trimestral (manutenção)" },
    { exame: "Rastreio Dermato", frequencia: "Anual (risco CA pele)" }
  ]
};