const UI_TRANSLATIONS = {
    "Configurações": "Settings", "Abrir configurações": "Open settings", "Fechar configurações": "Close settings",
    "Idioma": "Language", "Tema": "Theme", "Escuro": "Dark", "Claro": "Light",
    "As preferências ficam salvas neste navegador.": "Preferences are saved in this browser.",
    "Montar Deck": "Build a Deck", "Dicas por Arena": "Arena Tips", "Decks de exemplo": "Sample Decks",
    "Treinador de Erros": "Deck Coach", "Perfil": "Profile", "Gerador Inteligente de Decks para Clash Royale": "Smart Clash Royale Deck Builder",
    "Crie decks estratégicos personalizados para sua arena e estilo de jogo!": "Build strategic decks tailored to your arena and play style!",
    "Construtor de Deck": "Deck Builder", "Monte seu deck perfeito em 3 passos simples": "Build your perfect deck in 3 simple steps",
    "Escolha sua Arena": "Choose Your Arena", "Selecione seu Estilo de Jogo (Opcional)": "Choose Your Play Style (Optional)",
    "Cartas Favoritas (Opcional)": "Favorite Cards (Optional)", "Selecione até 4 cartas que você gosta de usar": "Choose up to 4 cards you like to use",
    "Buscar carta favorita": "Search favorite cards", "Filtrar cartas por tipo": "Filter cards by type", "Todas": "All", "Tropas": "Troops",
    "Construções": "Buildings", "Feitiços": "Spells", "Filtrar por custo de elixir": "Filter by elixir cost", "Qualquer custo": "Any cost",
    "GERAR MEU DECK": "BUILD MY DECK", "Importar deck por link ou código": "Import deck by link or code",
    "Defensivo": "Defensive", "Agressivo": "Aggressive", "Controle": "Control", "Longo Alcance": "Long Range", "Ataque Rápido": "Fast Cycle",
    "Por favor, selecione uma arena primeiro!": "Please choose an arena first!", "Erro ao gerar deck. Tente novamente.": "Could not build the deck. Please try again.",
    "Nenhuma carta encontrada com esses filtros.": "No cards match these filters.", "Comum": "Common", "Rara": "Rare", "Épica": "Epic", "Lendária": "Legendary", "Campeão": "Champion",
    "Monte seu deck e receba uma análise completa": "Build your deck and get a full analysis", "Monte seu Deck (8 cartas)": "Build Your Deck (8 cards)",
    "Buscar carta para análise": "Search cards to analyze", "Buscar carta pelo nome…": "Search cards by name…", "Todos os tipos": "All types", "Todas as raridades": "All rarities", "Analisar Deck": "Analyze Deck",
    "Perfil do Jogador": "Player Profile", "Seus dados e decks salvos": "Your profile and saved decks", "Minha conta neste dispositivo": "My account on this device",
    "Perfil salvo apenas neste navegador. Não há login ou sincronização entre dispositivos.": "Profile is saved in this browser only. There is no sign-in or cross-device sync.",
    "Foto de perfil": "Profile photo", "Nome do jogador": "Player name", "Como devemos chamar você?": "What should we call you?", "Descrição": "About",
    "Conte um pouco sobre seu estilo de jogo": "Tell us a little about your play style", "Salvar perfil": "Save profile", "Informações do jogador": "Player information",
    "Arena Atual:": "Current Arena:", "Não definida": "Not set", "Decks Salvos:": "Saved Decks:", "Decks Salvos": "Saved Decks", "Nenhum deck salvo ainda": "No saved decks yet",
    "Sem dicas disponíveis para esta arena.": "No tips available for this arena.", "Erros Comuns": "Common Mistakes", "Cartas Fortes": "Strong Cards", "Estratégia Recomendada": "Recommended Strategy", "Inimigos Comuns": "Common Matchups",
    "Não há cartas suficientes para sugerir um deck nesta arena.": "Not enough cards to suggest a deck in this arena.", "Dificuldade estimada:": "Estimated difficulty:", "Média de Elixir:": "Average Elixir:", "Alta": "High", "Média": "Medium", "Moderada": "Moderate",
    "Visão Geral": "Overview", "Como Defender": "How to Defend", "Como Atacar": "How to Attack", "Combos Principais": "Key Combos", "Pontos Fortes": "Strengths", "Pontos Fracos": "Weaknesses",
    "Cartas recentes e arenas revisadas em": "Cards and arenas last reviewed on", "Ferramenta independente, sem integração com estatísticas de partidas em tempo real e sem afiliação oficial com Clash Royale.": "Independent fan tool. It does not use live match statistics and is not affiliated with Clash Royale.",
    "Remover": "Remove", "Excluir": "Delete", "Salvar": "Save", "Compartilhar": "Share", "Sem resultados registrados para este deck ainda.": "No results saved for this deck yet.",
    "Escolha sua Arena": "Choose Your Arena", "Selecione seu Estilo de Jogo (Opcional)": "Choose Your Play Style (Optional)",
    "Selecione até 4 cartas que você gosta de usar": "Choose up to 4 cards you like to use", "Até 2 de elixir": "Up to 2 Elixir",
    "3 de elixir": "3 Elixir", "4 de elixir": "4 Elixir", "5 ou mais": "5 or more Elixir", "Seu Deck Gerado": "Your Generated Deck",
    "Média de Elixir": "Average Elixir", "Gerar Outro Deck": "Generate Another Deck", "Salvar Deck": "Save Deck",
    "Estratégias e conselhos para cada arena": "Strategies and advice for every arena", "Modelos fixos do projeto; não são estatísticas de meta em tempo real.": "Built-in sample decks; these are not live meta statistics.",
    "Monte seu Deck (8 cartas)": "Build Your Deck (8 cards)", "Informações": "Information", "Ações": "Actions",
    "Análise do Deck": "Deck Analysis", "Estatísticas": "Statistics", "Sugestões": "Suggestions", "Avisos": "Warnings",
    "Deck já tem 8 cartas!": "The deck already has 8 cards!", "Carta já está no deck!": "That card is already in the deck!",
    "Por favor, selecione uma arena primeiro!": "Please choose an arena first!", "Deck salvo com sucesso!": "Deck saved successfully!",
    "Deck compartilhado.": "Deck shared.", "Link copiado.": "Link copied.", "Código copiado.": "Code copied.",
    "Arena": "Arena", "Nenhum deck salvo ainda": "No saved decks yet", "Vitória": "Win", "Derrota": "Loss"
};

const CARD_NAMES_EN = Object.fromEntries(CARDS.map(card => [card.id, card.nameEn || card.name]));
Object.assign(CARD_NAMES_EN, {
    1: 'Knight', 2: 'Archers', 3: 'Giant', 4: 'Goblins', 5: 'Mini P.E.K.K.A.', 7: 'Prince',
    8: 'Baby Dragon', 9: 'Skeletons', 10: 'Valkyrie', 11: 'Skeleton Army', 12: 'Witch',
    13: 'Elite Barbarians', 14: 'Royal Giant', 15: 'P.E.K.K.A.', 16: 'Goblin Gang', 17: 'Minions',
    18: 'Fire Spirits', 19: 'Ice Spirits', 20: 'Golem', 21: 'Mega Knight', 22: 'Hog Rider',
    23: 'Balloon', 24: 'Lava Hound', 25: 'Musketeer', 26: 'Barbarians', 27: 'Wizard',
    28: 'Hunter', 29: 'Mega Minion', 30: 'Executioner', 31: 'Cannon', 32: 'Archer Tower',
    33: 'Goblin Hut', 34: 'Inferno Tower', 35: 'Tesla', 36: 'Giant Skeleton', 37: 'Furnace',
    38: 'Bomb Tower', 39: 'Elixir Collector', 40: 'X-Bow', 41: 'Arrows', 42: 'Fireball',
    43: 'Zap', 44: 'Poison', 45: 'Lightning', 46: 'Rocket', 47: 'The Log', 48: 'Freeze',
    49: 'Tornado', 50: 'Mirror', 51: 'Clone', 52: 'Rage', 53: 'Giant Snowball', 54: 'Earthquake'
});
let activeLanguage = localStorage.getItem('deckRoyaleLanguage') || 'pt-BR';
let activeTheme = localStorage.getItem('deckRoyaleTheme') || 'dark';
const originalTextNodes = new WeakMap();

function currentLanguage() { return activeLanguage; }
function getCardName(card) { return activeLanguage === 'en' ? (CARD_NAMES_EN[card.id] || card.name) : card.name; }
function getCardVariantLabel(card) {
    if (!card.variants?.includes('evolution')) return '';
    return activeLanguage === 'en' ? 'Champion Evolution available' : 'Evolução de Campeã disponível';
}
function translateText(text) {
    const original = String(text || '').trim();
    return activeLanguage === 'en' ? (UI_TRANSLATIONS[original] || original) : original;
}
function translateSubtree(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
        if (!originalTextNodes.has(node)) originalTextNodes.set(node, node.nodeValue);
        const original = originalTextNodes.get(node);
        const trimmed = original.trim();
        if (!trimmed) continue;
        const next = original.replace(trimmed, translateText(trimmed));
        if (node.nodeValue !== next) node.nodeValue = next;
    }
    if (root.nodeType === Node.ELEMENT_NODE) {
        const elements = [root, ...root.querySelectorAll('[placeholder], [aria-label]')];
        elements.forEach(element => {
            for (const attr of ['placeholder', 'aria-label']) {
                if (!element.hasAttribute(attr)) continue;
                const key = `original${attr}`;
                if (!element.dataset[key]) element.dataset[key] = element.getAttribute(attr);
                element.setAttribute(attr, translateText(element.dataset[key]));
            }
        });
    }
}
function applyLocale(language = activeLanguage) {
    activeLanguage = language === 'en' ? 'en' : 'pt-BR';
    localStorage.setItem('deckRoyaleLanguage', activeLanguage);
    document.documentElement.lang = activeLanguage === 'en' ? 'en' : 'pt-BR';
    translateSubtree(document.body);
    if (typeof uiManager === 'undefined') return;
    uiManager.updateDataTimestamp();
    uiManager.renderArenas();
    if (uiManager.selectedArena) uiManager.renderAvailableCards();
    if (uiManager.trainerInitialized) uiManager.renderTrainerCards();
    if (uiManager.trainerDeck.length) uiManager.updateTrainerDeck();
    if (uiManager.currentSection === 'tips') uiManager.showArenaTips(Number(document.getElementById('tipsArenaSelect').value || 0));
    if (uiManager.currentSection === 'meta') uiManager.showMetaDecks(Number(document.getElementById('metaArenaSelect').value || 0));
    if (deckGenerator.generatedDeck) uiManager.displayGeneratedDeck(deckGenerator.generatedDeck);
    uiManager.loadProfile();
}
function applyTheme(theme = activeTheme) {
    activeTheme = theme === 'light' ? 'light' : 'dark';
    localStorage.setItem('deckRoyaleTheme', activeTheme);
    document.documentElement.dataset.theme = activeTheme;
}
function initializeSettings() {
    const dialog = document.getElementById('settingsDialog');
    const languageSelect = document.getElementById('languageSelect');
    const themeSelect = document.getElementById('themeSelect');
    languageSelect.value = activeLanguage;
    themeSelect.value = activeTheme;
    document.getElementById('settingsOpenBtn').addEventListener('click', () => dialog.showModal());
    languageSelect.addEventListener('change', () => applyLocale(languageSelect.value));
    themeSelect.addEventListener('change', () => applyTheme(themeSelect.value));
    applyTheme(activeTheme);
    new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) translateSubtree(node.parentElement || node);
    }))).observe(document.body, { childList: true, subtree: true });
    applyLocale(activeLanguage);
}
