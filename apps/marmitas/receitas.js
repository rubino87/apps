// Banco de receitas.
// ing: [nome, quantidade POR PORÇÃO de adulto, unidade, seção]
// passos: [texto, minutos, mãos ocupadas? (1/0), equipamento]
// equipamento: forno, air (airfryer), pe (pressão elétrica), pp (pressão tradicional), boca (fogão)

const A = 'Açougue', H = 'Hortifrúti', M = 'Mercearia', F = 'Frios e laticínios';
const alho = n => ['Alho', n, 'dente', H];
const cebola = n => ['Cebola', n, 'un', H];
const azeite = n => ['Azeite', n, 'ml', M];
const limao = n => ['Limão', n, 'un', H];
const cheiro = n => ['Cheiro-verde', n, 'maço', H];

const R = (id, tipo, familia, nome, ing, passos, extra = {}) => ({ id, tipo, familia, nome, ing, passos, ...extra });

const RECEITAS = [
  // ---------- Proteínas ----------
  R('frango-desfiado', 'p', 'frango', 'Frango desfiado ao molho', [
    ['Peito de frango', 160, 'g', A], ['Molho de tomate', 50, 'g', M], cebola(.15), alho(.4), cheiro(.05)],
    [['Pique cebola e alho e coloque na panela elétrica com o frango, o molho e ½ xícara de água.', 10, 1],
     ['Pressão por 15 min (conte o tempo de pegar e soltar a pressão).', 30, 0, 'pe'],
     ['Desfie (sacudindo a panela tampada ou com 2 garfos), misture ao molho e finalize com cheiro-verde.', 8, 1]],
    { bebe: 'Pique o desfiado em fios curtos e sirva com um pouco do molho, para não ficar seco.' }),
  R('sobrecoxa-air', 'p', 'frango', 'Sobrecoxa com páprica na airfryer', [
    ['Sobrecoxa desossada', 170, 'g', A], ['Páprica doce', 1, 'g', M], alho(.4), limao(.15), azeite(3)],
    [['Tempere o frango com alho, limão, páprica, sal e azeite.', 10, 1],
     ['Airfryer 200 °C, 1ª leva, virando na metade.', 22, 0, 'air'],
     ['Airfryer 200 °C, 2ª leva.', 22, 0, 'air']],
    { bebe: 'Corte em pedaços pequenos e confira se não ficou cartilagem.' }),
  R('frango-cremoso', 'p', 'frango', 'Frango cremoso (estrogonofe leve)', [
    ['Peito de frango', 140, 'g', A], ['Creme de leite', 35, 'g', M], ['Molho de tomate', 30, 'g', M], cebola(.15), alho(.4), ['Mostarda', 3, 'g', M]],
    [['Corte o frango em cubos, pique cebola e alho.', 12, 1],
     ['Doure o frango em levas na panela larga.', 15, 1, 'boca'],
     ['Junte molho e mostarda, cozinhe e desligue com o creme de leite.', 10, 1, 'boca']],
    { bebe: 'Corte os cubos do bebê em pedaços menores.' }),
  R('carne-moida', 'p', 'boi', 'Carne moída refogada', [
    ['Patinho moído', 130, 'g', A], ['Tomate', .3, 'un', H], cebola(.2), alho(.4), cheiro(.05)],
    [['Pique cebola, alho e tomate.', 8, 1],
     ['Doure bem a carne (sem mexer demais), junte os temperos e o tomate.', 18, 1, 'boca']]),
  R('carne-panela', 'p', 'boi', 'Carne de panela desfiando', [
    ['Músculo ou acém', 180, 'g', A], cebola(.2), alho(.5), ['Extrato de tomate', 10, 'g', M], ['Louro', .1, 'folha', M]],
    [['Corte a carne em pedaços grandes, tempere e pique a cebola.', 10, 1],
     ['Sele a carne na pressão tradicional.', 10, 1, 'boca'],
     ['Pressão com água quente até a metade da carne (tradicional).', 45, 0, 'pp'],
     ['Desfie e reduza o caldo.', 8, 1, 'boca']],
    { bebe: 'Desfie bem e molhe com o caldo.' }),
  R('iscas-acebolada', 'p', 'boi', 'Iscas de carne aceboladas', [
    ['Coxão mole em iscas', 150, 'g', A], cebola(.4), alho(.3), ['Shoyu', 5, 'ml', M]],
    [['Corte a cebola em tiras e tempere a carne.', 8, 1],
     ['Grelhe em levas em fogo alto e junte a cebola no fim.', 18, 1, 'boca']],
    { bebe: 'Pique bem, contra a fibra: tirinha inteira é difícil de mastigar.' }),
  R('lombo-forno', 'p', 'porco', 'Lombo suíno assado com limão', [
    ['Lombo suíno', 170, 'g', A], alho(.6), limao(.2), azeite(4), cebola(.2)],
    [['Corte o lombo em medalhões grossos, tempere e forre a assadeira com cebola.', 10, 1],
     ['Forno 200 °C coberto com papel-alumínio.', 35, 0, 'forno'],
     ['Retire o alumínio e doure.', 15, 0, 'forno']],
    { bebe: 'Pique em pedaços pequenos e molhe com o caldo da assadeira.' }),
  R('linguica-forno', 'p', 'porco', 'Linguiça assada com cebola', [
    ['Linguiça toscana', 140, 'g', A], cebola(.4)],
    [['Fatie a cebola e arrume na assadeira com a linguiça.', 5, 1],
     ['Forno 220 °C, virando na metade.', 40, 0, 'forno']],
    { bebe: 'Linguiça é embutido, com muito sal: dê outra proteína ao bebê. Rodelas também engasgam.' }),
  R('tilapia-forno', 'p', 'peixe', 'Tilápia ao forno com tomate', [
    ['Filé de tilápia', 180, 'g', A], ['Tomate', .4, 'un', H], cebola(.2), limao(.2), azeite(5)],
    [['Tempere o peixe e fatie tomate e cebola.', 10, 1],
     ['Monte na assadeira e leve ao forno 200 °C.', 25, 0, 'forno']],
    { bebe: 'Confira as espinhas pedaço por pedaço.' }),
  R('almondega-air', 'p', 'boi', 'Almôndegas na airfryer', [
    ['Patinho moído', 140, 'g', A], cebola(.15), alho(.4), ['Aveia', 8, 'g', M], cheiro(.05), ['Molho de tomate', 40, 'g', M]],
    [['Misture a carne com cebola, alho, aveia e cheiro-verde; modele as bolinhas.', 18, 1],
     ['Airfryer 190 °C, 1ª leva.', 14, 0, 'air'],
     ['Airfryer 190 °C, 2ª leva.', 14, 0, 'air'],
     ['Aqueça o molho e envolva as almôndegas.', 7, 1, 'boca']],
    { bebe: 'Amasse ou corte em quatro: bolinha inteira pode engasgar.' }),
  R('omelete-forno', 'p', 'ovo', 'Omelete de forno', [
    ['Ovos', 2.2, 'un', F], ['Queijo muçarela', 20, 'g', F], ['Tomate', .25, 'un', H], cebola(.1), cheiro(.05)],
    [['Bata os ovos e pique o recheio.', 10, 1],
     ['Forno 180 °C em forma untada.', 30, 0, 'forno']],
    { bebe: 'Sirva em tirinhas, com o ovo bem assado.', naoCongela: true }),

  // ---------- Carboidratos ----------
  R('arroz-branco', 'c', 'arroz', 'Arroz branco', [['Arroz', 55, 'g', M], alho(.3), cebola(.05)],
    [['Refogue alho e arroz e junte água quente (2 por 1).', 7, 1, 'boca'], ['Cozinhe tampado em fogo baixo.', 18, 0, 'boca']]),
  R('arroz-integral', 'c', 'arroz', 'Arroz integral', [['Arroz integral', 55, 'g', M], alho(.3)],
    [['Refogue o alho, junte o arroz e água (2 por 1).', 5, 1], ['Cozinhe tampado.', 35, 0, 'boca']]),
  R('macarrao', 'c', 'massa', 'Macarrão ao alho e óleo', [['Macarrão parafuso', 80, 'g', M], alho(.5), azeite(8)],
    [['Ferva a água e cozinhe o macarrão al dente.', 18, 0, 'boca'], ['Escorra e salteie no alho e azeite.', 6, 1, 'boca']]),
  R('batata-rustica', 'c', 'batata', 'Batata rústica na airfryer', [['Batata', 200, 'g', H], azeite(5), ['Páprica doce', .5, 'g', M]],
    [['Lave, corte em gomos e tempere.', 10, 1], ['Airfryer 200 °C, sacudindo na metade.', 25, 0, 'air']]),
  R('batata-doce', 'c', 'batata', 'Batata-doce assada', [['Batata-doce', 200, 'g', H], azeite(4)],
    [['Lave e corte em rodelas grossas.', 8, 1], ['Forno 200 °C.', 40, 0, 'forno']], { bebe: 'Em pedaços macios.' }),
  R('pure-batata', 'c', 'batata', 'Purê de batata', [['Batata', 220, 'g', H], ['Leite', 40, 'ml', F], ['Manteiga', 6, 'g', F]],
    [['Descasque e corte as batatas.', 10, 1], ['Cozinhe na pressão elétrica (8 min).', 22, 0, 'pe'], ['Amasse com leite e manteiga.', 8, 1]]),
  R('cuscuz', 'c', 'massa', 'Cuscuz marroquino', [['Cuscuz marroquino', 55, 'g', M], azeite(5), cheiro(.05)],
    [['Hidrate com água fervente (1 por 1), tampe 5 min e solte com garfo.', 8, 1]]),

  // ---------- Feijões ----------
  R('feijao', 'f', 'feijao', 'Feijão carioca', [['Feijão carioca', 30, 'g', M], alho(.3), cebola(.08), ['Louro', .1, 'folha', M]],
    [['Escolha e lave o feijão (de molho desde cedo, se der).', 4, 1], ['Pressão elétrica, 30 min.', 50, 0, 'pe'], ['Refogue alho e cebola e junte ao feijão.', 7, 1, 'boca']]),
  R('feijao-preto', 'f', 'feijao', 'Feijão preto', [['Feijão preto', 30, 'g', M], alho(.3), cebola(.08), ['Louro', .1, 'folha', M]],
    [['Escolha e lave o feijão (de molho desde cedo, se der).', 4, 1], ['Pressão elétrica, 35 min.', 55, 0, 'pe'], ['Refogue alho e cebola e junte ao feijão.', 7, 1, 'boca']]),
  R('lentilha', 'f', 'feijao', 'Lentilha', [['Lentilha', 35, 'g', M], alho(.3), cebola(.1)],
    [['Refogue alho e cebola, junte lentilha e água.', 6, 1, 'boca'], ['Cozinhe até ficar macia.', 25, 0, 'boca']]),

  // ---------- Saladas e legumes (crus em primeiro lugar) ----------
  R('vinagrete', 's', 'crua', 'Vinagrete', [['Tomate', .5, 'un', H], cebola(.15), ['Pimentão', .1, 'un', H], limao(.15), azeite(4)],
    [['Pique tudo em cubinhos. Guarde sem sal e tempere na hora.', 15, 1]],
    { bebe: 'Pique miúdo; o pimentão pode ficar de fora.' }),
  R('cenoura-ralada', 's', 'crua', 'Cenoura e beterraba raladas', [['Cenoura', .5, 'un', H], ['Beterraba', .3, 'un', H], limao(.15)],
    [['Lave, descasque e rale. Guarde em potes separados.', 12, 1]],
    { bebe: 'Sempre ralada fina: cenoura crua em pedaço engasga.' }),
  R('repolho', 's', 'crua', 'Repolho fatiado com maçã', [['Repolho', 70, 'g', H], ['Maçã', .15, 'un', H], limao(.15), azeite(4)],
    [['Fatie fino o repolho e a maçã (limão na maçã).', 10, 1]],
    { bebe: 'Fatie bem fino e rale a maçã do bebê.' }),
  R('pepino-tomate', 's', 'crua', 'Pepino, tomate-cereja e hortelã', [['Pepino', .35, 'un', H], ['Tomate-cereja', 60, 'g', H], ['Hortelã', .08, 'maço', H]],
    [['Lave e corte. Guarde com papel-toalha no pote.', 10, 1]], { bebe: 'Corte o tomate-cereja em quatro, no comprimento, e o pepino em tiras finas.' }),
  R('folhas', 's', 'crua', 'Mix de folhas', [['Alface', .15, 'pé', H], ['Rúcula', .12, 'maço', H]],
    [['Lave, deixe de molho, seque bem e guarde com papel-toalha.', 15, 1]],
    { bebe: 'Pique as folhas bem miúdas.' }),
  R('legumes-forno', 's', 'cozida', 'Abobrinha e abóbora assadas', [['Abobrinha', .25, 'un', H], ['Abóbora', 80, 'g', H], azeite(5)],
    [['Corte em cubos e tempere.', 12, 1], ['Forno 220 °C.', 30, 0, 'forno']], { bebe: 'Em pedaços macios.' }),
  R('brocolis', 's', 'cozida', 'Brócolis no alho', [['Brócolis', .2, 'maço', H], alho(.4), azeite(4)],
    [['Separe os floretes e lave.', 6, 1], ['Cozinhe no vapor e salteie no alho.', 10, 1, 'boca']], { bebe: 'Florete bem macio.' }),
];
