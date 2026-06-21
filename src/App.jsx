import React, { useState, useMemo, useEffect } from 'react';
import { MEDICAMENTOS } from './medicamentos/index.js';
import './App.css';
import logoPraxis from './assets/logo.jpg.png'; 

function App() {
  const [medico, setMedico] = useState(null);
  const [authScreen, setAuthScreen] = useState('login');
  
  // Auth States
  const [inputNome, setInputNome] = useState('');
  const [inputCRM, setInputCRM] = useState('');
  const [inputRQE, setInputRQE] = useState('');
  const [inputSenha, setInputSenha] = useState('');
  const [authError, setAuthError] = useState('');

  // App States
  const [step, setStep] = useState(1);
  const [medicamentoSelecionado, setMedicamentoSelecionado] = useState(null);
  const [paciente, setPaciente] = useState({ 
    nome: '', 
    email: '', 
    peso: '', 
    altura: '', 
    idade: '', 
    creatinina: '', 
    sexo: 'masculino', 
    clcr: null, 
    bsa: null 
  });
  
  const [doseManual, setDoseManual] = useState('');
  const [tipoUso, setTipoUso] = useState('continuo');
  const [validadeReceita, setValidadeReceita] = useState('6 meses');
  
  // Documents States
  const [docReceita, setDocReceita] = useState('');
  const [docOrientacoes, setDocOrientacoes] = useState('');
  const [docExames, setDocExames] = useState('');
  const [documentoParaImprimir, setDocumentoParaImprimir] = useState(null);

  // Modal QR Code State
  const [modalOpen, setModalOpen] = useState(false);
  const [linkCompartilhar, setLinkCompartilhar] = useState('');

  // --- EFEITOS E LÓGICA DE AUTH ---
  useEffect(() => {
    const dadosSalvos = localStorage.getItem('praxis_medico_data');
    if (dadosSalvos) { setAuthScreen('login'); } else { setAuthScreen('cadastro'); }
  }, []);

  const handleCadastro = () => {
    if (!inputNome || !inputCRM || !inputSenha) { setAuthError('Preencha os campos obrigatórios.'); return; }
    const novoMedico = { nome: inputNome, crm: inputCRM, rqe: inputRQE, senha: inputSenha };
    localStorage.setItem('praxis_medico_data', JSON.stringify(novoMedico));
    setMedico(novoMedico);
    setAuthError('');
  };

  const handleLogin = () => {
    const dadosSalvos = localStorage.getItem('praxis_medico_data');
    if (!dadosSalvos) { setAuthError('Nenhum cadastro encontrado.'); return; }
    const medicoSalvo = JSON.parse(dadosSalvos);
    if (inputSenha === medicoSalvo.senha) { setMedico(medicoSalvo); setAuthError(''); } else { setAuthError('Senha incorreta.'); }
  };

  const handleLogout = () => { setMedico(null); setAuthScreen('login'); setInputSenha(''); setAuthError(''); };

  // --- LÓGICA CLÍNICA ---
  const listaMedicamentos = useMemo(() => {
    return [...MEDICAMENTOS].sort((a, b) => a.nome.localeCompare(b.nome));
  }, []);

  useEffect(() => { if (!medico) setStep(1); }, [medico]);

  useEffect(() => {
    const { peso, altura, idade, creatinina, sexo } = paciente;
    if (peso && idade && creatinina && !isNaN(parseFloat(creatinina)) && parseFloat(creatinina) > 0) {
      const p = parseFloat(peso); const i = parseFloat(idade); const c = parseFloat(creatinina);
      let resultado = ((140 - i) * p) / (72 * c);
      if (sexo === 'feminino') resultado *= 0.85;
      setPaciente(prev => ({ ...prev, clcr: resultado.toFixed(0) }));
    } else {
      setPaciente(prev => ({ ...prev, clcr: null }));
    }
    if (peso && altura) {
      const p = parseFloat(peso); const h = parseFloat(altura);
      const bsaCalc = 0.007184 * Math.pow(p, 0.425) * Math.pow(h, 0.725);
      setPaciente(prev => ({ ...prev, bsa: bsaCalc.toFixed(2) }));
    }
  }, [paciente.peso, paciente.altura, paciente.idade, paciente.creatinina, paciente.sexo]);

  useEffect(() => {
    if (step === 3 && medicamentoSelecionado && paciente.peso) {
      const med = medicamentoSelecionado;
      let doseCalc = 0;
      if (med.regras.dose_padrao_fixa) { doseCalc = med.regras.dose_padrao_fixa; } 
      else { const pesoNum = parseFloat(paciente.peso); doseCalc = pesoNum * med.regras.dose_padrao_kg; }
      if (med.regras.dose_maxima_mg && doseCalc > med.regras.dose_maxima_mg) doseCalc = med.regras.dose_maxima_mg;
      
      if (med.via === 'intravenosa') { setDoseManual(doseCalc.toString()); } 
      else {
        let qtd = doseCalc / med.apresentacao;
        if (!med.pode_fracionar) qtd = Math.round(qtd); else qtd = Math.round(qtd * 2) / 2;
        setDoseManual((qtd * med.apresentacao).toString());
      }
    }
  }, [step, medicamentoSelecionado, paciente.peso]);

  const dadosValidacao = useMemo(() => {
    if (step !== 3 || !doseManual) return null;
    const med = medicamentoSelecionado;
    const pesoNum = parseFloat(paciente.peso);
    const doseAtual = parseFloat(doseManual);
    const qtdUnidades = doseAtual / med.apresentacao;
    const totalMensal = Math.ceil(qtdUnidades * 30);
    
    let minSeguro = 0; let maxSeguro = 0;
    if (med.regras.dose_min_kg) {
      minSeguro = Math.round(pesoNum * med.regras.dose_min_kg);
      maxSeguro = Math.round(pesoNum * med.regras.dose_max_kg);
    } else {
      minSeguro = med.regras.dose_min_mg || 0;
      maxSeguro = med.regras.dose_max_mg || 9999;
    }
    const tetoAbsoluto = med.regras.dose_maxima_mg;
    if (maxSeguro > tetoAbsoluto) maxSeguro = tetoAbsoluto;
    
    let erro = null; let aviso = null;
    if (doseAtual > tetoAbsoluto) erro = `ERRO: Dose acima do teto (${tetoAbsoluto}mg).`;
    else if (doseAtual > maxSeguro) erro = `PERIGO: Dose tóxica (> ${maxSeguro}mg).`;
    else if (doseAtual < minSeguro) aviso = `Atenção: Subdose (< ${minSeguro}mg).`;
    
    if (med.via === 'oral') {
      if (!Number.isInteger(qtdUnidades) && !med.pode_fracionar && !erro) erro = "ERRO: Não fracionável.";
      else if (!Number.isInteger(qtdUnidades) && !erro) aviso = aviso ? `${aviso} Partir comprimidos.` : "Nota: Partir comprimidos.";
    }
    return { doseAtual, qtdUnidades, totalMensal, erro, aviso, minSeguro, maxSeguro };
  }, [doseManual, step, medicamentoSelecionado, paciente.peso]);

  useEffect(() => {
    if (step === 3 && dadosValidacao && !dadosValidacao.erro) {
      const med = medicamentoSelecionado;
      const { qtdUnidades, totalMensal } = dadosValidacao;
      const tracos = "----------------------------------------";
      let textoFinalReceita = "";

      if (med.via === 'intravenosa') {
        const linhaTitulo = `1) ${med.nome_comercial} (${med.nome}) ${med.apresentacao}mg ${tracos} ${qtdUnidades} frasco(s)`;
        const linhaDiluicao = `   Diluir ${doseManual}mg (${qtdUnidades} frascos) em ${med.detalhes_iv.volume} de ${med.detalhes_iv.diluente}.`;
        const linhaInfusao = `   Infusão: ${med.detalhes_iv.infusao}`;
        const linhaPreMed = `   Pré-medicação: ${med.detalhes_iv.pre_medicacao}`;
        const linhaValidade = validadeReceita ? `\n\n   (Válida por ${validadeReceita})` : "";
        textoFinalReceita = `${linhaTitulo}\n\n${linhaPreMed}\n\n${linhaDiluicao}\n${linhaInfusao}${linhaValidade}`;
      } else {
        let usoFinal = "uso contínuo";
        if (tipoUso === 'mensal') usoFinal = `${totalMensal} comprimidos ao mês`;
        const linhaTitulo = `1) ${med.nome_comercial} (${med.nome}) ${med.apresentacao}mg ${tracos} ${usoFinal}`;
        const frequencia = med.nome.includes('Micofenolato') ? '12/12' : '24/24';
        const linhaPosologia = `   Tomar ${qtdUnidades} comprimido(s) de ${frequencia} horas.`;
        const linhaValidade = validadeReceita ? `\n\n   (Válida por ${validadeReceita})` : "";
        textoFinalReceita = `${linhaTitulo}\n\n${linhaPosologia}${linhaValidade}`;
      }

      setDocReceita(textoFinalReceita);
      setDocOrientacoes(`ORIENTAÇÕES (${med.nome})\n\nEFEITOS: ${med.texto_efeitos}\nVACINAÇÃO: ${med.texto_vacinacao}\nSINAIS DE ALERTA: Febre ou sangramentos.`);
      let exames = "SOLICITAÇÃO DE EXAMES\n\n";
      med.vigilancia.forEach(v => exames += `- ${v.exame} (${v.frequencia})\n`);
      exames += `\nDiagnóstico: Monitoramento (CID Z51.8)\nValidade: ${validadeReceita}`;
      setDocExames(exames);
    }
  }, [dadosValidacao, tipoUso, validadeReceita]);

  // --- FUNÇÕES DE CALENDÁRIO ---
  const gerarLinkCalendar = (tipo) => {
    if (!medicamentoSelecionado) return;
    
    // Calcula datas
    const hoje = new Date();
    let dataInicio = new Date();
    let titulo = "";
    let detalhes = "";
    
    if (tipo === 'paciente') {
      dataInicio.setDate(hoje.getDate() + 30);
      titulo = `Exames de Controle - ${medicamentoSelecionado.nome}`;
      detalhes = `Realizar exames de segurança para uso de ${medicamentoSelecionado.nome_comercial}. Ver pedido médico.`;
    } else {
      const mesesValidade = parseInt(validadeReceita) || 6;
      dataInicio.setMonth(hoje.getMonth() + mesesValidade);
      dataInicio.setDate(dataInicio.getDate() - 15);
      titulo = `Renovar Receita: ${paciente.nome}`;
      detalhes = `Paciente em uso de ${medicamentoSelecionado.nome}. Entrar em contato para renovação de receita e avaliação de exames. Email: ${paciente.email}`;
    }

    const formatGoogle = (date) => date.toISOString().replace(/-|:|\.\d\d\d/g, "").split("T")[0];
    const dataStr = formatGoogle(dataInicio);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titulo)}&details=${encodeURIComponent(detalhes)}&dates=${dataStr}/${dataStr}`;
    
    if (tipo === 'medico') {
      // Para o médico, abre direto
      window.open(url, '_blank');
    } else {
      // Para o paciente, abre o Modal com QR Code
      setLinkCompartilhar(url);
      setModalOpen(true);
    }
  };

  const imprimir = (tipo) => {
    setDocumentoParaImprimir(tipo);
    setTimeout(() => { window.print(); setDocumentoParaImprimir(null); }, 100);
  };

  if (!medico) {
    return (
      <div className="container screen-only" style={{height: '100vh', display: 'flex', alignItems: 'center'}}>
        <div className="card auth-card">
          <div style={{textAlign: 'center', marginBottom: '20px'}}>
            <img src={logoPraxis} alt="Logo" className="auth-logo" />
            <h1 className="main-title">Protocolos de Prescrição</h1>
          </div>
          <p className="subtitle">Acesso Restrito - Neurologia</p>
          {authScreen === 'cadastro' ? (
            <>
              <h2 className="section-title">Configurar Perfil</h2>
              <div className="input-group"><label>Nome Completo</label><input type="text" placeholder="Ex: Dr. João Silva" value={inputNome} onChange={e => setInputNome(e.target.value)} /></div>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'15px'}}>
                <div className="input-group"><label>CRM / UF</label><input type="text" placeholder="12345 MG" value={inputCRM} onChange={e => setInputCRM(e.target.value)} /></div>
                <div className="input-group"><label>RQE</label><input type="text" placeholder="9988" value={inputRQE} onChange={e => setInputRQE(e.target.value)} /></div>
              </div>
              <div className="input-group"><label>Senha</label><input type="password" value={inputSenha} onChange={e => setInputSenha(e.target.value)} /></div>
              {authError && <div className="alert">{authError}</div>}
              <button className="btn-imprimir" onClick={handleCadastro} style={{background: '#0B1B32'}}>Salvar</button>
              <div style={{marginTop:'20px', textAlign:'center', fontSize:'0.85rem'}}><span className="link-action" onClick={() => setAuthScreen('login')}>Voltar ao Login</span></div>
            </>
          ) : (
            <>
              <div className="input-group"><label>Senha de Acesso</label><input type="password" autoFocus value={inputSenha} onChange={e => setInputSenha(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()} /></div>
              {authError && <div className="alert">{authError}</div>}
              <button className="btn-imprimir" onClick={handleLogin} style={{background: '#0B1B32'}}>Entrar</button>
              <div style={{marginTop:'20px', textAlign:'center', fontSize:'0.85rem'}}><span className="link-action" onClick={() => setAuthScreen('cadastro')}>Novo Cadastro</span></div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="screen-only" style={{textAlign: 'center', marginBottom: '10px'}}>
        <img src={logoPraxis} alt="Logo" className="app-logo-main" />
      </div>

      <div className="screen-only top-bar">
        <div className="medico-info">Médico: <strong>{medico.nome}</strong></div>
        <button className="btn-logout" onClick={handleLogout}>Sair</button>
      </div>

      {step === 1 && (
        <div className="card screen-only" style={{maxWidth: '800px', margin: '0 auto'}}>
          <div className="header" style={{borderBottom:'1px solid #f1f5f9', paddingBottom:'15px', marginBottom:'20px'}}>
             <h1 className="main-title" style={{margin:0}}>Triagem do Paciente</h1>
          </div>
          {/* CAMPO DE NOME E EMAIL */}
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
            <div className="input-group"><label>Nome Completo</label><input type="text" value={paciente.nome} onChange={e => setPaciente({...paciente, nome: e.target.value})} /></div>
            <div className="input-group"><label>E-mail (Opcional)</label><input type="email" placeholder="paciente@email.com" value={paciente.email} onChange={e => setPaciente({...paciente, email: e.target.value})} /></div>
          </div>
          
          <div className="patient-grid" style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px'}}>
            <div className="input-group"><label>Peso (kg)</label><input type="number" value={paciente.peso} onChange={e => setPaciente({...paciente, peso: e.target.value})} /></div>
            <div className="input-group"><label>Altura (cm)</label><input type="number" placeholder="Ex: 170" value={paciente.altura} onChange={e => setPaciente({...paciente, altura: e.target.value})} /></div>
            <div className="input-group"><label>Idade (anos)</label><input type="number" value={paciente.idade} onChange={e => setPaciente({...paciente, idade: e.target.value})} /></div>
          </div>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
            <div className="input-group"><label>Creatinina (mg/dL)</label><input type="number" step="0.1" value={paciente.creatinina} onChange={e => setPaciente({...paciente, creatinina: e.target.value})} /></div>
            <div className="input-group"><label>Sexo</label><div style={{display: 'flex', gap: '15px', marginTop: '8px'}}><label style={{cursor:'pointer', fontSize:'0.9rem'}}><input type="radio" checked={paciente.sexo === 'masculino'} onChange={() => setPaciente({...paciente, sexo: 'masculino'})} /> Masc</label><label style={{cursor:'pointer', fontSize:'0.9rem'}}><input type="radio" checked={paciente.sexo === 'feminino'} onChange={() => setPaciente({...paciente, sexo: 'feminino'})} /> Fem</label></div></div>
          </div>
          <div style={{display:'flex', gap:'15px', marginTop:'5px'}}>
            {paciente.clcr && <div style={{flex:1, background: '#dbeafe', padding: '15px', borderRadius: '8px', textAlign: 'center'}}><span style={{color: '#1e40af', fontWeight: 'bold', fontSize:'0.8rem'}}>CLCR ESTIMADO</span><div style={{fontSize: '1.8rem', fontWeight: '800', color: '#1e3a8a'}}>{paciente.clcr} <small style={{fontSize:'1rem'}}>ml/min</small></div></div>}
            {paciente.bsa && <div style={{flex:1, background: '#e0e7ff', padding: '15px', borderRadius: '8px', textAlign: 'center'}}><span style={{color: '#3730a3', fontWeight: 'bold', fontSize:'0.8rem'}}>SUPERFÍCIE (BSA)</span><div style={{fontSize: '1.8rem', fontWeight: '800', color: '#312e81'}}>{paciente.bsa} <small style={{fontSize:'1rem'}}>m²</small></div></div>}
          </div>
          <button className="btn-imprimir" style={{background: '#2563eb'}} disabled={!paciente.nome || !paciente.peso} onClick={() => setStep(2)}>Continuar</button>
        </div>
      )}

      {step === 2 && (
        <div className="screen-only">
          <button className="btn-voltar" onClick={() => setStep(1)}>← Voltar</button>
          <div style={{background:'white', padding:'15px 20px', borderRadius:'10px', marginBottom:'20px', display:'flex', justifyContent:'space-between', alignItems:'center', border:'1px solid #e2e8f0'}}>
             <div><strong style={{color:'#1e293b', fontSize:'1rem'}}>{paciente.nome}</strong><span style={{color:'#64748b', fontSize:'0.9rem', marginLeft:'10px'}}>{paciente.peso}kg • {paciente.altura ? `${paciente.altura}cm • ` : ''} {paciente.idade}a • Cr {paciente.creatinina}</span></div>
             {paciente.clcr && <div className="badge" style={{fontSize:'0.85rem', padding:'5px 12px', borderRadius:'4px', fontWeight:'bold', background: paciente.clcr < 30 ? '#fee2e2' : '#dcfce7', color: paciente.clcr < 30 ? '#991b1b' : '#166534'}}>ClCr: {paciente.clcr}</div>}
          </div>
          <h1 className="main-title" style={{textAlign:'left', margin:'0 0 20px 0'}}>Selecione o Protocolo</h1>
          <div className="grid-menu">
            {listaMedicamentos.map((med) => (
              <button key={med.id} className="med-button" onClick={() => { setMedicamentoSelecionado(med); setStep(3); }}>
                <span className="med-name">{med.nome}</span><span className="med-ref">{med.nome_comercial}</span>
                {med.via === 'intravenosa' && <span style={{marginTop:'5px', fontSize:'0.75rem', color:'#C5A059', fontWeight:'bold'}}>ENDOVENOSO</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className={`card-container screen-only ${documentoParaImprimir ? 'hide-on-print' : ''}`}> 
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <button onClick={() => setStep(2)} className="btn-voltar">← Trocar Medicamento</button>
            <div style={{fontSize:'0.9rem', color:'#64748b'}}>Paciente: <strong>{paciente.nome}</strong> ({paciente.peso}kg)</div>
          </div>
          
          <div className="card prescription-container">
            {/* TÍTULO */}
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'baseline', borderBottom:'1px solid #f1f5f9', paddingBottom:'10px'}}>
              <h1 className="main-title" style={{margin:0, textAlign:'left'}}>{medicamentoSelecionado.nome}</h1>
              <span style={{color:'#64748b', fontSize:'0.9rem'}}>{medicamentoSelecionado.nome_comercial} • {medicamentoSelecionado.apresentacao}mg • {medicamentoSelecionado.via}</span>
            </div>

            {/* LINHA DE CONTROLES DE PRESCRIÇÃO (Horizontal) */}
            <div className="prescription-row">
              {paciente.clcr < 50 && (
                <div className="prescription-alert-row">
                   <div style={{padding:'10px 15px', background:'#fff7ed', borderLeft:'4px solid #f97316', color:'#9a3412', fontSize:'0.9rem', borderRadius:'4px', fontWeight:'bold'}}>
                     ⚠️ {medicamentoSelecionado.texto_renal}
                   </div>
                </div>
              )}

              {/* Input Dose */}
              <div className="input-group" style={{margin:0}}>
                <label>Dose Calculada (mg)</label>
                <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                   <input type="number" value={doseManual} onChange={e => setDoseManual(e.target.value)} style={{fontSize:'1.2rem', fontWeight:'bold', color:'#0B1B32', height:'45px'}} />
                </div>
              </div>

              {/* Detalhes da Dose (Info visual) */}
              <div style={{display:'flex', flexDirection:'column', justifyContent:'center'}}>
                 <span style={{fontSize:'0.85rem', color:'#64748b', fontWeight:'bold', textTransform:'uppercase'}}>Quantidade</span>
                 <span style={{fontSize:'1.1rem', color:'#1e293b', fontWeight:'600'}}>
                   {medicamentoSelecionado.via === 'intravenosa' ? `${dadosValidacao?.qtdUnidades || 0} frascos` : `${dadosValidacao?.qtdUnidades || 0} comprimidos`}
                 </span>
              </div>

              {/* Seletor de Uso (Só aparece se Oral) */}
              {medicamentoSelecionado.via === 'oral' ? (
                <div className="input-group" style={{margin:0}}>
                  <label>Frequência/Uso</label>
                  <select value={tipoUso} onChange={e => setTipoUso(e.target.value)} style={{height:'45px'}}>
                    <option value="continuo">Uso Contínuo</option>
                    <option value="mensal">Qtd. Mensal</option>
                  </select>
                </div>
              ) : (
                <div style={{display:'flex', flexDirection:'column', justifyContent:'center'}}>
                   <span style={{fontSize:'0.85rem', color:'#64748b', fontWeight:'bold', textTransform:'uppercase'}}>Via</span>
                   <span style={{fontSize:'1rem', color:'#d97706', fontWeight:'bold'}}>Intravenosa</span>
                </div>
              )}

              {/* Validade */}
              <div className="input-group" style={{margin:0}}>
                <label>Validade Receita</label>
                <input type="text" value={validadeReceita} onChange={e => setValidadeReceita(e.target.value)} style={{height:'45px'}} />
              </div>
            </div>
            
            {/* ALERTAS, VALIDAÇÃO E BOTÕES DE CALENDÁRIO */}
            {dadosValidacao && (
              <div className={`result-box ${dadosValidacao.erro ? 'warning' : ''}`} style={{display:'flex', flexWrap:'wrap'}}>
                 <div style={{flexGrow: 1}}>
                   {dadosValidacao.erro ? <span style={{color: '#b91c1c', fontWeight: 'bold'}}>⛔ {dadosValidacao.erro}</span> : 
                    <span style={{color:'#166534', fontWeight:'bold'}}>✅ Dose Segura ({dadosValidacao.minSeguro} - {dadosValidacao.maxSeguro} mg)</span>}
                   {dadosValidacao.aviso && <span style={{color:'#d97706', marginLeft:'15px', fontWeight:'bold'}}>⚠️ {dadosValidacao.aviso}</span>}
                 </div>
                 
                 {/* BOTÕES DE CALENDÁRIO */}
                 {!dadosValidacao.erro && (
                   <div style={{display:'flex', gap:'10px', marginTop:'5px'}}>
                      <button 
                        onClick={() => gerarLinkCalendar('paciente')}
                        title="Link Google Calendar para o paciente"
                        style={{background:'white', border:'1px solid #C5A059', color:'#0B1B32', padding:'5px 10px', borderRadius:'4px', cursor:'pointer', fontWeight:'bold', fontSize:'0.8rem', display:'flex', alignItems:'center', gap:'5px'}}
                      >
                        📅 Lembrete Paciente
                      </button>
                      <button 
                        onClick={() => gerarLinkCalendar('medico')}
                        title="Link Google Calendar para sua agenda"
                        style={{background:'#0B1B32', border:'none', color:'#C5A059', padding:'5px 10px', borderRadius:'4px', cursor:'pointer', fontWeight:'bold', fontSize:'0.8rem', display:'flex', alignItems:'center', gap:'5px'}}
                      >
                        🔔 Meu Alerta
                      </button>
                   </div>
                 )}
              </div>
            )}

            {/* GRIDS DE DOCUMENTOS (Lado a Lado) */}
            <div className="docs-grid">
              <BlockDoc title="💊 Receita" val={docReceita} setVal={setDocReceita} printFn={() => imprimir('receita')} disable={!!dadosValidacao?.erro} />
              <BlockDoc title="ℹ️ Orientações" val={docOrientacoes} setVal={setDocOrientacoes} printFn={() => imprimir('orientacoes')} disable={!!dadosValidacao?.erro} />
              <BlockDoc title="🩸 Exames" val={docExames} setVal={setDocExames} printFn={() => imprimir('exames')} disable={!!dadosValidacao?.erro} />
            </div>

          </div>
        </div>
      )}

      {/* MODAL QR CODE */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Agendar Exames</h2>
            <p className="modal-desc">Peça ao paciente para apontar a câmera:</p>
            
            <div className="qr-code-container">
              {/* Usa API pública para gerar QR Code sem instalar lib extra */}
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&color=0B1B32&data=${encodeURIComponent(linkCompartilhar)}`} 
                alt="QR Code" 
                className="qr-code-img"
              />
            </div>
            
            <div className="modal-actions">
               <a href={`https://wa.me/?text=${encodeURIComponent("Olá! Segue o link para agendar seus exames de controle no Google Calendar: " + linkCompartilhar)}`} target="_blank" rel="noreferrer" className="btn-whatsapp">
                 Enviar via WhatsApp
               </a>
               <button className="btn-fechar" onClick={() => setModalOpen(false)}>Fechar</button>
            </div>
          </div>
        </div>
      )}

      <PrintTemplate type="receita" title="RECEITA MÉDICA" content={docReceita} show={documentoParaImprimir === 'receita'} patient={paciente} medico={medico} isIV={medicamentoSelecionado?.via === 'intravenosa'} />
      <PrintTemplate type="orientacoes" title="ORIENTAÇÕES AO PACIENTE" content={docOrientacoes} show={documentoParaImprimir === 'orientacoes'} patient={paciente} medico={medico} />
      <PrintTemplate type="exames" title="SOLICITAÇÃO DE EXAMES" content={docExames} show={documentoParaImprimir === 'exames'} patient={paciente} medico={medico} />
    </div>
  );
}

const BlockDoc = ({ title, val, setVal, printFn, disable }) => (
  <div className="doc-editor-block">
    <div className="doc-header"><span>{title}</span><button className="btn-mini-print" onClick={printFn} disabled={disable} style={{opacity: disable ? 0.5 : 1}}>Imprimir</button></div>
    <textarea className="doc-textarea" value={val} onChange={e => setVal(e.target.value)} />
  </div>
);

const PrintTemplate = ({ title, content, show, patient, medico, isIV }) => {
  if (!show) return null;
  let usageTitle = "Uso Oral";
  if (isIV) usageTitle = "Uso Endovenoso (Restrito Hospitalar)";
  return (
    <div className="print-area">
      <div className="print-header-row">
        <img src={logoPraxis} alt="Logo" className="print-logo" />
        <div className="print-doc-info">
          <h1>PRÁXIS NEUROLOGIA</h1>
          <h2>{title}</h2>
          <div className="medico-details"><strong>{medico?.nome}</strong><br/>CRM: {medico?.crm} {medico?.rqe ? `• RQE: ${medico.rqe}` : ''}</div>
        </div>
      </div>
      <div className="print-patient">
        <div><span className="label">Paciente:</span> <span className="value">{patient.nome}</span></div>
        <div className="date">{new Date().toLocaleDateString()}</div>
      </div>
      <div className={title === 'RECEITA MÉDICA' ? "print-body-box" : "print-content"}>
        {title === 'RECEITA MÉDICA' && <div className="print-usage-title">{usageTitle}</div>}
        <pre className="print-pre-text">{content}</pre>
      </div>
      <div className="print-footer"><div className="signature-line">Assinatura / Carimbo</div></div>
    </div>
  );
};

export default App;