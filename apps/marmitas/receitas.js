// Banco de receitas.
// ing: [nome, quantidade POR PORÇÃO de adulto, unidade, seção]
// passos: [texto, minutos, mãos ocupadas? (1/0), equipamento, ingredientes usados no passo]
// Picar alho, cebola, cheiro-verde e tomate é uma etapa própria no preparo (ver CORTES no app.js).
// corte: forma do corte quando não é picado.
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
    [['Coloque na panela elétrica o frango, a cebola, o alho, o molho, sal e ½ xícara de água.', 5, 1, null, ['Peito de frango', 'Cebola', 'Alho', 'Molho de tomate']],
     ['Pressão por 15 min (conte o tempo de pegar e soltar a pressão).', 30, 0, 'pe', []],
     ['Desfie (sacudindo a panela tampada ou com 2 garfos), misture ao molho e finalize com o cheiro-verde.', 8, 1, null, ['Cheiro-verde']]],
    { bebe: 'Pique o desfiado em fios curtos e sirva com um pouco do molho, para não ficar seco.' }),
  R('sobrecoxa-air', 'p', 'frango', 'Sobrecoxa com páprica na airfryer', [
    ['Sobrecoxa desossada', 170, 'g', A], ['Páprica doce', 1, 'g', M], alho(.4), limao(.15), azeite(3)],
    [['Tempere o frango com alho, limão, páprica, sal e azeite.', 7, 1, null, ['Sobrecoxa desossada', 'Alho', 'Limão', 'Páprica doce', 'Azeite']],
     ['Airfryer 200 °C, 1ª leva, virando na metade.', 22, 0, 'air', []],
     ['Airfryer 200 °C, 2ª leva.', 22, 0, 'air', []]],
    { bebe: 'Corte em pedaços pequenos e confira se não ficou cartilagem.' }),
  R('frango-cremoso', 'p', 'frango', 'Frango cremoso (estrogonofe leve)', [
    ['Peito de frango', 140, 'g', A], ['Creme de leite', 35, 'g', M], ['Molho de tomate', 30, 'g', M], cebola(.15), alho(.4), ['Mostarda', 3, 'g', M]],
    [['Corte o frango em cubos e tempere com sal.', 8, 1, null, ['Peito de frango']],
     ['Doure o frango em levas na panela larga, com a cebola e o alho.', 15, 1, 'boca', ['Cebola', 'Alho']],
     ['Junte o molho e a mostarda, cozinhe e desligue com o creme de leite. Acerte o sal.', 10, 1, 'boca', ['Molho de tomate', 'Mostarda', 'Creme de leite']]],
    { bebe: 'Corte os cubos do bebê em pedaços menores.' }),
  R('carne-moida', 'p', 'boi', 'Carne moída refogada', [
    ['Patinho moído', 130, 'g', A], ['Tomate', .3, 'un', H], cebola(.2), alho(.4), cheiro(.05)],
    [['Doure bem a carne (sem mexer demais), junte cebola, alho, tomate e sal. Finalize com o cheiro-verde.', 18, 1, 'boca', ['Patinho moído', 'Cebola', 'Alho', 'Tomate', 'Cheiro-verde']]]),
  R('carne-panela', 'p', 'boi', 'Carne de panela desfiando', [
    ['Músculo ou acém', 180, 'g', A], cebola(.2), alho(.5), ['Extrato de tomate', 10, 'g', M], ['Louro', .1, 'folha', M]],
    [['Corte a carne em pedaços grandes e tempere com alho e sal.', 7, 1, null, ['Músculo ou acém', 'Alho']],
     ['Sele a carne na pressão tradicional e refogue a cebola junto.', 10, 1, 'boca', ['Cebola']],
     ['Junte o extrato, o louro e água quente até a metade da carne e feche a pressão (tradicional).', 45, 0, 'pp', ['Extrato de tomate', 'Louro']],
     ['Desfie, reduza o caldo e acerte o sal.', 8, 1, 'boca', []]],
    { bebe: 'Desfie bem e molhe com o caldo.' }),
  R('iscas-acebolada', 'p', 'boi', 'Iscas de carne aceboladas', [
    ['Coxão mole em iscas', 150, 'g', A], cebola(.4), alho(.3), ['Shoyu', 5, 'ml', M]],
    [['Tempere a carne com alho, shoyu e uma pitada de sal (o shoyu já salga).', 5, 1, null, ['Coxão mole em iscas', 'Alho', 'Shoyu']],
     ['Grelhe em levas em fogo alto e junte a cebola no fim.', 18, 1, 'boca', ['Cebola']]],
    { corte: { Cebola: 'em tiras' }, bebe: 'Pique bem, contra a fibra: tirinha inteira é difícil de mastigar.' }),
  R('lombo-forno', 'p', 'porco', 'Lombo suíno assado com limão', [
    ['Lombo suíno', 170, 'g', A], alho(.6), limao(.2), azeite(4), cebola(.2)],
    [['Corte o lombo em medalhões grossos, tempere com alho, limão, azeite e sal e forre a assadeira com a cebola.', 8, 1, null, ['Lombo suíno', 'Alho', 'Limão', 'Azeite', 'Cebola']],
     ['Forno 200 °C coberto com papel-alumínio.', 35, 0, 'forno', []],
     ['Retire o alumínio e doure.', 15, 0, 'forno', []]],
    { corte: { Cebola: 'em rodelas' }, bebe: 'Pique em pedaços pequenos e molhe com o caldo da assadeira.' }),
  R('linguica-forno', 'p', 'porco', 'Linguiça assada com cebola', [
    ['Linguiça toscana', 140, 'g', A], cebola(.4)],
    [['Arrume a cebola e a linguiça na assadeira (a linguiça já é salgada).', 4, 1, null, ['Linguiça toscana', 'Cebola']],
     ['Forno 220 °C, virando na metade.', 40, 0, 'forno', []]],
    { corte: { Cebola: 'fatiada' }, bebe: 'Linguiça é embutido, com muito sal: dê outra proteína ao bebê. Rodelas também engasgam.' }),
  R('tilapia-forno', 'p', 'peixe', 'Tilápia ao forno com tomate', [
    ['Filé de tilápia', 180, 'g', A], ['Tomate', .4, 'un', H], cebola(.2), limao(.2), azeite(5)],
    [['Tempere o peixe com limão e sal.', 5, 1, null, ['Filé de tilápia', 'Limão']],
     ['Monte na assadeira com tomate, cebola e azeite e leve ao forno 200 °C.', 25, 0, 'forno', ['Tomate', 'Cebola', 'Azeite']]],
    { corte: { Tomate: 'em rodelas', Cebola: 'em rodelas' }, bebe: 'Confira as espinhas pedaço por pedaço.' }),
  R('almondega-air', 'p', 'boi', 'Almôndegas na airfryer', [
    ['Patinho moído', 140, 'g', A], cebola(.15), alho(.4), ['Aveia', 8, 'g', M], cheiro(.05), ['Molho de tomate', 40, 'g', M]],
    [['Misture a carne com cebola, alho, aveia, cheiro-verde e sal; modele as bolinhas.', 15, 1, null, ['Patinho moído', 'Cebola', 'Alho', 'Aveia', 'Cheiro-verde']],
     ['Airfryer 190 °C, 1ª leva.', 14, 0, 'air', []],
     ['Airfryer 190 °C, 2ª leva.', 14, 0, 'air', []],
     ['Aqueça o molho com uma pitada de sal e envolva as almôndegas.', 7, 1, 'boca', ['Molho de tomate']]],
    { bebe: 'Amasse ou corte em quatro: bolinha inteira pode engasgar.' }),

  R('frango-legumes', 'p', 'frango', 'Frango em cubos com legumes', [
    ['Peito de frango', 140, 'g', A], ['Cenoura', .25, 'un', H], ['Abobrinha', .2, 'un', H], cebola(.15), alho(.4), azeite(4), cheiro(.05)],
    [['Corte o frango, a cenoura e a abobrinha em cubos; tempere o frango com sal.', 12, 1, null, ['Peito de frango', 'Cenoura', 'Abobrinha']],
     ['Doure o frango em levas no azeite, com a cebola e o alho.', 15, 1, 'boca', ['Azeite', 'Cebola', 'Alho']],
     ['Junte a cenoura e um pouco de água, tampe; depois a abobrinha. Acerte o sal e finalize com o cheiro-verde.', 12, 1, 'boca', ['Cheiro-verde']]],
    { bebe: 'Cubos bem macios e picados pequenos.' }),
  R('escondidinho', 'p', 'boi', 'Escondidinho de carne moída', [
    ['Patinho moído', 110, 'g', A], ['Mandioca descascada', 130, 'g', H], ['Leite', 25, 'ml', F], ['Manteiga', 4, 'g', F], ['Queijo muçarela', 12, 'g', F], cebola(.15), alho(.4), ['Molho de tomate', 30, 'g', M], cheiro(.05)],
    [['Pressão elétrica: mandioca coberta de água com sal.', 35, 0, 'pe', ['Mandioca descascada']],
     ['Doure a carne com cebola, alho, molho e sal; finalize com o cheiro-verde.', 15, 1, 'boca', ['Patinho moído', 'Cebola', 'Alho', 'Molho de tomate', 'Cheiro-verde']],
     ['Amasse a mandioca (tire os fiapos) com leite, manteiga e sal; monte sobre a carne e cubra com o queijo.', 12, 1, null, ['Leite', 'Manteiga', 'Queijo muçarela']],
     ['Forno 200 °C para gratinar.', 20, 0, 'forno', []]],
    { bebe: 'Misture bem a carne com o purê e confira se não sobrou fiapo de mandioca.' }),
  R('bife-panela', 'p', 'boi', 'Bife de panela ao molho', [
    ['Coxão mole em bifes', 160, 'g', A], cebola(.3), alho(.4), ['Molho de tomate', 45, 'g', M]],
    [['Tempere os bifes com alho e sal.', 8, 1, null, ['Coxão mole em bifes', 'Alho']],
     ['Sele os bifes na pressão tradicional e junte a cebola.', 12, 1, 'boca', ['Cebola']],
     ['Junte o molho e ½ xícara de água e feche a pressão (tradicional).', 25, 0, 'pp', ['Molho de tomate']]],
    { bebe: 'Desfie ou pique bem pequeno, contra a fibra.' }),

  // ---------- Carboidratos ----------
  R('arroz-branco', 'c', 'arroz', 'Arroz branco', [['Arroz', 55, 'g', M], alho(.3), cebola(.05)],
    [['Refogue alho, cebola e arroz, junte água quente (2 por 1) e sal.', 7, 1, 'boca', ['Arroz', 'Alho', 'Cebola']],
     ['Cozinhe tampado em fogo baixo.', 18, 0, 'boca', []]]),
  R('macarrao', 'c', 'massa', 'Macarrão ao alho e óleo', [['Macarrão parafuso', 80, 'g', M], alho(.5), azeite(8)],
    [['Ferva a água com sal e cozinhe o macarrão al dente.', 18, 0, 'boca', ['Macarrão parafuso']],
     ['Escorra e salteie no alho e azeite. Prove o sal.', 6, 1, 'boca', ['Alho', 'Azeite']]]),
  R('batata-rustica', 'c', 'batata', 'Batata rústica na airfryer', [['Batata', 200, 'g', H], azeite(5), ['Páprica doce', .5, 'g', M]],
    [['Lave, corte em gomos e tempere com azeite, páprica e sal.', 10, 1, null, ['Batata', 'Azeite', 'Páprica doce']],
     ['Airfryer 200 °C, sacudindo na metade.', 25, 0, 'air', []]]),
  R('pure-batata', 'c', 'batata', 'Purê de batata', [['Batata', 220, 'g', H], ['Leite', 40, 'ml', F], ['Manteiga', 6, 'g', F]],
    [['Descasque e corte as batatas.', 10, 1, null, ['Batata']],
     ['Cozinhe na pressão elétrica com água e sal (8 min).', 22, 0, 'pe', []],
     ['Amasse com leite, manteiga e uma pitada de sal.', 8, 1, null, ['Leite', 'Manteiga']]]),

  R('arroz-cenoura', 'c', 'arroz', 'Arroz com cenoura', [['Arroz', 50, 'g', M], ['Cenoura', .2, 'un', H], alho(.3), cebola(.05)],
    [['Rale a cenoura.', 4, 1, null, ['Cenoura']], ['Refogue alho, cebola, cenoura e arroz, junte água quente (2 por 1) e sal.', 8, 1, 'boca', ['Alho', 'Cebola', 'Arroz']], ['Cozinhe tampado em fogo baixo.', 18, 0, 'boca', []]]),
  R('arroz-brocolis', 'c', 'arroz', 'Arroz com brócolis', [['Arroz', 50, 'g', M], ['Brócolis', .1, 'maço', H], alho(.4), cebola(.05)],
    [['Lave e pique o brócolis bem miúdo.', 6, 1, null, ['Brócolis']], ['Refogue alho, cebola e arroz, junte água quente (2 por 1) e sal.', 7, 1, 'boca', ['Alho', 'Cebola', 'Arroz']], ['Cozinhe tampado, juntando o brócolis na metade.', 18, 0, 'boca', []]]),
  R('arroz-grega', 'c', 'arroz', 'Arroz à grega simples', [['Arroz', 50, 'g', M], ['Cenoura', .15, 'un', H], ['Vagem', 20, 'g', H], ['Milho em conserva', 20, 'g', M], alho(.3), cebola(.05)],
    [['Corte a cenoura e a vagem bem miúdas.', 8, 1, null, ['Cenoura', 'Vagem']], ['Refogue alho, cebola, legumes e arroz, junte água quente (2 por 1) e sal.', 8, 1, 'boca', ['Alho', 'Cebola', 'Arroz']], ['Cozinhe tampado e misture o milho no fim.', 18, 0, 'boca', ['Milho em conserva']]],
    { bebe: 'Amasse os grãos de milho: inteiros podem engasgar.' }),
  R('mandioca', 'c', 'batata', 'Mandioca cozida', [['Mandioca descascada', 180, 'g', H], ['Manteiga', 5, 'g', F]],
    [['Pressão elétrica: mandioca coberta de água com sal.', 35, 0, 'pe', ['Mandioca descascada']], ['Escorra, tire os fiapos e passe na manteiga.', 6, 1, null, ['Manteiga']]],
    { bebe: 'Bem macia, amassada e sem o fiapo do meio.' }),
  R('pure-mandioquinha', 'c', 'batata', 'Purê de mandioquinha', [['Mandioquinha', 200, 'g', H], ['Leite', 30, 'ml', F], ['Manteiga', 5, 'g', F]],
    [['Descasque e corte a mandioquinha.', 10, 1, null, ['Mandioquinha']], ['Cozinhe na pressão elétrica com água e sal (6 min).', 18, 0, 'pe', []], ['Amasse com leite, manteiga e uma pitada de sal.', 8, 1, null, ['Leite', 'Manteiga']]]),
  R('pure-abobora', 'c', 'batata', 'Purê de abóbora', [['Abóbora', 220, 'g', H], alho(.3), azeite(4)],
    [['Descasque e corte a abóbora.', 10, 1, null, ['Abóbora']], ['Cozinhe na pressão elétrica com pouca água e sal (8 min).', 20, 0, 'pe', []], ['Refogue o alho no azeite, junte a abóbora e amasse. Acerte o sal.', 8, 1, 'boca', ['Alho', 'Azeite']]]),
  R('polenta', 'c', 'massa', 'Polenta cremosa', [['Fubá', 40, 'g', M], ['Manteiga', 5, 'g', F], alho(.2)],
    [['Refogue o alho na manteiga, junte água e sal; acrescente o fubá mexendo até engrossar.', 20, 1, 'boca', ['Alho', 'Manteiga', 'Fubá']]],
    { bebe: 'Sirva morna. No reaquecer, junte um pouco de água ou leite.' }),
  R('farofa-cenoura', 'c', 'farofa', 'Farofa de cenoura', [['Farinha de mandioca', 35, 'g', M], ['Cenoura', .25, 'un', H], cebola(.1), alho(.2), ['Manteiga', 8, 'g', F], cheiro(.03)],
    [['Rale a cenoura.', 4, 1, null, ['Cenoura']], ['Refogue cebola, alho e cenoura na manteiga, junte a farinha, sal e o cheiro-verde.', 10, 1, 'boca', ['Cebola', 'Alho', 'Manteiga', 'Farinha de mandioca', 'Cheiro-verde']]],
    { bebe: 'Misture ao feijão ou ao molho: farofa seca pode engasgar.' }),
  R('macarrao-tomate', 'c', 'massa', 'Macarrão ao molho de tomate', [['Macarrão parafuso', 75, 'g', M], ['Molho de tomate', 70, 'g', M], alho(.3), cebola(.08), azeite(3)],
    [['Ferva a água com sal e cozinhe o macarrão al dente.', 18, 0, 'boca', ['Macarrão parafuso']], ['Refogue alho e cebola no azeite, junte o molho, acerte o sal e misture ao macarrão.', 9, 1, 'boca', ['Alho', 'Cebola', 'Azeite', 'Molho de tomate']]]),

  // ---------- Feijões ----------
  R('feijao', 'f', 'feijao', 'Feijão carioca', [['Feijão carioca', 30, 'g', M], alho(.3), cebola(.08), ['Louro', .1, 'folha', M]],
    [['Escolha e lave o feijão (de molho desde cedo, se der).', 4, 1, null, ['Feijão carioca']],
     ['Pressão elétrica com água e louro, 30 min.', 50, 0, 'pe', ['Louro']],
     ['Refogue alho e cebola, junte ao feijão e coloque sal.', 7, 1, 'boca', ['Alho', 'Cebola']]]),
  R('feijao-preto', 'f', 'feijao', 'Feijão preto', [['Feijão preto', 30, 'g', M], alho(.3), cebola(.08), ['Louro', .1, 'folha', M]],
    [['Escolha e lave o feijão (de molho desde cedo, se der).', 4, 1, null, ['Feijão preto']],
     ['Pressão elétrica com água e louro, 35 min.', 55, 0, 'pe', ['Louro']],
     ['Refogue alho e cebola, junte ao feijão e coloque sal.', 7, 1, 'boca', ['Alho', 'Cebola']]]),
  R('lentilha', 'f', 'feijao', 'Lentilha', [['Lentilha', 35, 'g', M], alho(.3), cebola(.1)],
    [['Refogue alho e cebola, junte a lentilha, água e sal.', 6, 1, 'boca', ['Alho', 'Cebola', 'Lentilha']],
     ['Cozinhe até ficar macia. Prove e acerte o sal.', 25, 0, 'boca', []]]),

  // ---------- Saladas e legumes (crus em primeiro lugar) ----------
  R('vinagrete', 's', 'crua', 'Vinagrete', [['Tomate', .5, 'un', H], cebola(.15), ['Pimentão', .1, 'un', H], limao(.15), azeite(4)],
    [['Corte o pimentão em cubinhos e misture com tomate, cebola, limão e azeite. Guarde sem sal e tempere na hora.', 8, 1, null, ['Pimentão', 'Tomate', 'Cebola', 'Limão', 'Azeite']]],
    { bebe: 'Pique miúdo; o pimentão pode ficar de fora.' }),
  R('cenoura-ralada', 's', 'crua', 'Cenoura e beterraba raladas', [['Cenoura', .5, 'un', H], ['Beterraba', .3, 'un', H], limao(.15)],
    [['Lave, descasque e rale. Guarde em potes separados, sem tempero (limão e sal na hora).', 12, 1, null, ['Cenoura', 'Beterraba', 'Limão']]],
    { bebe: 'Sempre ralada fina: cenoura crua em pedaço engasga.' }),
  R('repolho', 's', 'crua', 'Repolho fatiado com maçã', [['Repolho', 70, 'g', H], ['Maçã', .15, 'un', H], limao(.15), azeite(4)],
    [['Fatie fino o repolho e a maçã (limão na maçã). Azeite e sal só na hora.', 10, 1, null, ['Repolho', 'Maçã', 'Limão', 'Azeite']]],
    { bebe: 'Fatie bem fino e rale a maçã do bebê.' }),
  R('pepino-tomate', 's', 'crua', 'Pepino, tomate-cereja e hortelã', [['Pepino', .35, 'un', H], ['Tomate-cereja', 60, 'g', H], ['Hortelã', .08, 'maço', H]],
    [['Lave e corte. Guarde com papel-toalha no pote; sal só na hora.', 10, 1, null, ['Pepino', 'Tomate-cereja', 'Hortelã']]],
    { bebe: 'Corte o tomate-cereja em quatro, no comprimento, e o pepino em tiras finas.' }),
  R('folhas', 's', 'crua', 'Mix de folhas', [['Alface', .15, 'pé', H], ['Rúcula', .12, 'maço', H]],
    [['Lave, deixe de molho, seque bem e guarde com papel-toalha.', 15, 1, null, ['Alface', 'Rúcula']]],
    { bebe: 'Pique as folhas bem miúdas.' }),
  R('legumes-forno', 's', 'cozida', 'Abobrinha e abóbora assadas', [['Abobrinha', .25, 'un', H], ['Abóbora', 80, 'g', H], azeite(5)],
    [['Corte em cubos e tempere com azeite e sal.', 12, 1, null, ['Abobrinha', 'Abóbora', 'Azeite']],
     ['Forno 220 °C.', 30, 0, 'forno', []]],
    { bebe: 'Em pedaços macios.' }),
  R('brocolis', 's', 'cozida', 'Brócolis no alho', [['Brócolis', .2, 'maço', H], alho(.4), azeite(4)],
    [['Separe os floretes e lave.', 6, 1, null, ['Brócolis']],
     ['Cozinhe no vapor e salteie no alho com azeite e sal.', 10, 1, 'boca', ['Alho', 'Azeite']]],
    { bebe: 'Florete bem macio.' }),
];
