// Uma ficha por negócio. É a única coisa que muda de um cliente para outro.
// No sistema real, cada ficha vem do banco, escolhida pelo domínio acessado.
// Todos os nomes, preços e endereços abaixo são fictícios.
(function (raiz) {
  const funcionamento = { dias: [1, 2, 3, 4, 5, 6], abre: '09:00', fecha: '19:00', intervalo: 30, diasParaFrente: 26 };
  const servicos = lista => lista.map(([nome, minutos, preco], i) => ({ id: 's' + (i + 1), nome, minutos, preco, visivel: true }));
  const equipe = nomes => nomes.map((nome, i) => ({ id: 'p' + (i + 1), nome, atende: true, almoco: [720, 780] }));

  const FICHAS = {
    barbearia: {
      segmento: 'barbearia', nome: 'Navalha Norte', frase: 'Corte clássico, sem fila', endereco: 'Rua das Palmeiras, 120',
      dominio: 'navalhanorte.com.br', whatsapp: '',
      visual: { cor: '#d3202e', fundo: 'escuro', letra: 'classica', cantos: 12, logo: '', capa: '' },
      mostrar: { precos: true, qualquerProfissional: true, endereco: true },
      funcionamento: { ...funcionamento },
      mensagemRetorno: 'Já está na hora de dar um trato no visual?',
      servicos: servicos([['Corte', 30, 45], ['Barba', 30, 40], ['Corte e barba', 60, 75], ['Sobrancelha', 30, 20]]),
      equipe: equipe(['Caio', 'Renan', 'Téo'])
    },
    cilios: {
      segmento: 'cilios', nome: 'Studio Olhar Claro', frase: 'Seu olhar pronto ao acordar', endereco: 'Av. Central, 845, sala 3',
      dominio: 'studioolharclaro.com.br', whatsapp: '',
      visual: { cor: '#b0506b', fundo: 'claro', letra: 'classica', cantos: 24, logo: '', capa: '' },
      mostrar: { precos: true, qualquerProfissional: false, endereco: true },
      funcionamento: { ...funcionamento },
      mensagemRetorno: 'Já está na hora da manutenção dos cílios?',
      servicos: servicos([['Fio a fio', 120, 130], ['Volume brasileiro', 150, 160], ['Manutenção', 90, 80], ['Remoção', 30, 30]]),
      equipe: equipe(['Marina'])
    },
    unhas: {
      segmento: 'unhas', nome: 'Ateliê Ponta Firme', frase: 'Unhas bem-feitas, com hora marcada', endereco: 'Rua Sete, 18',
      dominio: 'ateliepontafirme.com.br', whatsapp: '',
      visual: { cor: '#6b2a5b', fundo: 'claro', letra: 'moderna', cantos: 12, logo: '', capa: '' },
      mostrar: { precos: true, qualquerProfissional: true, endereco: true },
      funcionamento: { ...funcionamento },
      mensagemRetorno: 'Já está na hora da manutenção das unhas?',
      servicos: servicos([['Manicure', 60, 35], ['Esmaltação em gel', 60, 60], ['Alongamento em gel', 150, 140], ['Manutenção', 90, 80]]),
      equipe: equipe(['Bia', 'Joana'])
    }
  };
  if (typeof module !== 'undefined') module.exports = FICHAS; else raiz.FICHAS = FICHAS;
})(this);
