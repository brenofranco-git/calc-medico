export const micofenolato = {
  id: "mic_002",
  nome: "Micofenolato de Mofetila",
  nome_comercial: "CellCept",
  apresentacao: 500,
  via: "oral",
  pode_fracionar: false,
  regras: {
    dose_padrao_kg: 20, 
    dose_min_kg: 10,
    dose_max_kg: 45,
    dose_maxima_mg: 3000,
  },
  texto_renal: "ClCr < 25 ml/min: Evitar doses > 1g 2x/dia.",
  texto_efeitos: "Diarreia (muito comum), desconforto abdominal, dor de cabeça, risco aumentado de infecções.",
  texto_vacinacao: "Evitar vacinas de vírus vivo. Recomendado atualizar cartão vacinal antes do início.",
  vigilancia: [
    { exame: "Hemograma", frequencia: "Mensal" },
    { exame: "Raio-X Tórax", frequencia: "Anual" }
  ]
};