function readSavedDecks() {
    try {
        const stored = JSON.parse(localStorage.getItem('savedDecks') || '[]');
        if (!Array.isArray(stored)) return [];

        const knownCardIds = new Set(CARDS.map(card => card.id));
        return stored.filter(deck =>
            deck &&
            Number.isSafeInteger(deck.id) &&
            Number.isInteger(deck.arena) &&
            ARENAS.some(arena => arena.number === deck.arena) &&
            Array.isArray(deck.cards) &&
            deck.cards.length === DECK_RULES.deckSize &&
            new Set(deck.cards).size === DECK_RULES.deckSize &&
            deck.cards.every(id => knownCardIds.has(id)) &&
            Number.isFinite(deck.avgElixir) &&
            typeof deck.category === 'string' &&
            typeof deck.name === 'string'
        );
    } catch {
        return [];
    }
}

function writeSavedDecks(decks) {
    try {
        localStorage.setItem('savedDecks', JSON.stringify(decks));
        return true;
    } catch {
        return false;
    }
}

function escapeHtml(value) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => entities[character]);
}
// ===== UI MANAGER =====

class UIManager {
    constructor() {
        this.selectedArena = null;
        this.selectedStyle = null;
        this.favoriteCards = [];
        this.currentFilter = 'all';
        this.trainerDeck = [];
        this.trainerInitialized = false;
        this.currentSection = 'builder';
    }

    // Initialize UI components
    init() {
        initializeSettings();
        this.renderArenas();
        this.setupEventListeners();
        this.setupNavigation();
        this.updateDataTimestamp();
        this.loadProfile();
        this.loadSharedDeckFromUrl();
    }

    updateDataTimestamp() {
        const timeElement = document.getElementById('gameDataUpdatedAt');
        if (!timeElement || !GAME_DATA_UPDATED_AT) return;
        timeElement.dateTime = GAME_DATA_UPDATED_AT;
        timeElement.textContent = new Date(`${GAME_DATA_UPDATED_AT}T12:00:00`).toLocaleDateString(currentLanguage());
        timeElement.title = GAME_DATA_SOURCE;
    }

    // Render arena selection grid
    renderArenas() {
        const arenaGrid = document.getElementById('arenaGrid');
        arenaGrid.innerHTML = '';

        ARENAS.forEach(arena => {
            const arenaCard = document.createElement('div');
            arenaCard.className = 'arena-card';
            arenaCard.dataset.arenaId = arena.id;
            arenaCard.dataset.arenaNumber = arena.number;

            arenaCard.innerHTML = `
                <div class="arena-icon">${arena.icon}</div>
                <div class="arena-name">${arena.name}</div>
                <div class="arena-number">${arena.number === 0 ? "Training Camp" : `Arena ${arena.number}`}</div>
            `;

            arenaCard.addEventListener('click', () => this.selectArena(arena));
            arenaGrid.appendChild(arenaCard);
        });
    }

    // Select arena
    selectArena(arena) {
        this.selectedArena = arena;
        const availableIds = new Set(CARDS.filter(card => card.unlockedArena <= arena.number).map(card => card.id));
        this.favoriteCards = this.favoriteCards.filter(id => availableIds.has(id));

        // Update UI
        document.querySelectorAll('.arena-card').forEach(card => {
            card.classList.remove('selected');
        });
        document.querySelector(`[data-arena-id="${arena.id}"]`).classList.add('selected');

        // Update available cards
        this.renderAvailableCards();
    }

    // Render available cards for selected arena
    renderAvailableCards() {
        if (!this.selectedArena) return;

        const cardsGrid = document.getElementById('cardsGrid');
        cardsGrid.innerHTML = '';

        const availableCards = CARDS.filter(card =>
            card.unlockedArena <= this.selectedArena.number
        );
        const query = this.normalizeCardSearch(document.getElementById('cardsSearchInput').value);
        const elixirFilter = document.getElementById('cardsElixirFilter').value;

        const filteredCards = availableCards.filter(card => {
            const matchesType = this.currentFilter === 'all' || card.type === this.currentFilter;
            const searchableNames = [card.name, card.nameEn, getCardName(card), ...(card.aliases || [])]
                .map(name => this.normalizeCardSearch(name));
            const matchesName = !query || searchableNames.some(name => name.includes(query));
            const costs = card.elixirOptions || [card.elixir];
            const matchesCost = elixirFilter === 'all' || costs.some(cost => {
                if (elixirFilter === '2') return cost <= 2;
                if (elixirFilter === '5') return cost >= 5;
                return cost === Number(elixirFilter);
            });
            return matchesType && matchesName && matchesCost;
        });
        document.getElementById('cardsResultsCount').textContent = currentLanguage() === 'en'
            ? `${filteredCards.length} of ${availableCards.length} cards`
            : `${filteredCards.length} de ${availableCards.length} cartas`;

        if (filteredCards.length === 0) {
            cardsGrid.innerHTML = '<p class="empty-message">Nenhuma carta encontrada com esses filtros.</p>';
            return;
        }

        filteredCards.forEach(card => {
            const cardItem = document.createElement('div');
            cardItem.className = 'card-item';
            cardItem.dataset.cardId = card.id;

            // Check if already selected
            if (this.favoriteCards.includes(card.id)) {
                cardItem.classList.add('selected');
            }

            // Disable if max favorites reached
            if (this.favoriteCards.length >= 4 && !this.favoriteCards.includes(card.id)) {
                cardItem.classList.add('disabled');
            }

            cardItem.innerHTML = `
                <div class="card-elixir">${card.elixirLabel || card.elixir}</div>
                <div class="card-icon">${card.icon}</div>
                <div class="card-name">${getCardName(card)}</div>
                ${getCardVariantLabel(card) ? `<div class="card-variant">${getCardVariantLabel(card)}</div>` : ''}
                <div class="card-rarity">${this.getRarityLabel(card.rarity)}</div>
            `;

            cardItem.addEventListener('click', () => this.toggleFavoriteCard(card));
            cardsGrid.appendChild(cardItem);
        });
    }

    normalizeCardSearch(value) {
        return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
    }

    getRarityLabel(rarity) {
        const labels = {
            common: 'Comum', rare: 'Rara', epic: 'Épica',
            legendary: 'Lendária', champion: currentLanguage() === 'en' ? 'Champion' : 'Campeão',
            hero: currentLanguage() === 'en' ? 'Hero' : 'Herói'
        };
        return labels[rarity] || '';
    }

    // Toggle favorite card
    toggleFavoriteCard(card) {
        const index = this.favoriteCards.indexOf(card.id);

        if (index > -1) {
            // Remove from favorites
            this.favoriteCards.splice(index, 1);
        } else {
            // Add to favorites (max 4)
            if (this.favoriteCards.length < 4) {
                this.favoriteCards.push(card.id);
            }
        }

        this.renderAvailableCards();
    }

    // Setup event listeners
    setupEventListeners() {
        // Style buttons
        document.querySelectorAll('.style-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.style-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedStyle = btn.dataset.style;
            });
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentFilter = btn.dataset.filter;
                this.renderAvailableCards();
            });
        });

        document.getElementById('cardsSearchInput').addEventListener('input', () => this.renderAvailableCards());
        document.getElementById('cardsElixirFilter').addEventListener('change', () => this.renderAvailableCards());
        document.getElementById('trainerSearchInput').addEventListener('input', () => this.renderTrainerCards());
        document.getElementById('trainerTypeFilter').addEventListener('change', () => this.renderTrainerCards());
        document.getElementById('trainerRarityFilter').addEventListener('change', () => this.renderTrainerCards());

        document.getElementById('importDeckBtn').addEventListener('click', () => this.promptImportDeck());

        // Generate deck button
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generateDeck();
        });

        // Generate another deck button
        document.getElementById('generateAnotherBtn').addEventListener('click', () => {
            this.generateDeck();
        });

        // Save deck button
        document.getElementById('saveDeckBtn').addEventListener('click', () => {
            this.saveDeck();
        });

        // Share button
        document.getElementById('shareBtn').addEventListener('click', () => {
            this.shareDeck();
        });

        // Mobile menu
        const mobileMenuButton = document.querySelector('.mobile-menu-btn');
        const navigation = document.querySelector('.nav');
        mobileMenuButton.addEventListener('click', () => {
            const expanded = navigation.classList.toggle('active');
            mobileMenuButton.setAttribute('aria-expanded', String(expanded));
            mobileMenuButton.setAttribute(
                'aria-label',
                expanded ? 'Fechar menu de navegação' : 'Abrir menu de navegação'
            );
        });

        // Tips arena selector
        document.getElementById('tipsArenaSelect').addEventListener('change', (e) => {
            this.showArenaTips(parseInt(e.target.value));
        });

        // Meta arena selector
        document.getElementById('metaArenaSelect').addEventListener('change', (e) => {
            this.showMetaDecks(parseInt(e.target.value));
        });

        // Trainer analyze button
        document.getElementById('analyzeBtn').addEventListener('click', () => {
            this.analyzeDeck();
        });
    }

    // Setup navigation
    setupNavigation() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const section = btn.dataset.section;
                this.showSection(section);

                // Update active nav button
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Close mobile menu and keep its accessibility state in sync.
                document.querySelector('.nav').classList.remove('active');
                const menuButton = document.querySelector('.mobile-menu-btn');
                menuButton.setAttribute('aria-expanded', 'false');
                menuButton.setAttribute('aria-label', 'Abrir menu de navegação');
            });
        });

        // Populate arena selectors
        this.populateArenaSelectors();
    }

    // Show specific section
    showSection(sectionId) {
        this.currentSection = sectionId;
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionId).classList.add('active');

        // Initialize section-specific content
        if (sectionId === 'tips') {
            this.showArenaTips(0);
        } else if (sectionId === 'meta') {
            this.showMetaDecks(0);
        } else if (sectionId === 'trainer') {
            if (!this.trainerInitialized) {
                this.initTrainer();
                this.trainerInitialized = true;
            }
        } else if (sectionId === 'profile') {
            this.loadProfile();
        }
    }

    // Populate arena selectors
    populateArenaSelectors() {
        const tipsSelect = document.getElementById('tipsArenaSelect');
        const metaSelect = document.getElementById('metaArenaSelect');

        ARENAS.forEach(arena => {
            const option1 = document.createElement('option');
            option1.value = arena.number;
            option1.textContent = `${arena.icon} ${arena.number === 0 ? 'Training Camp' : `Arena ${arena.number}: ${arena.name}`}`;
            tipsSelect.appendChild(option1);

            const option2 = document.createElement('option');
            option2.value = arena.number;
            option2.textContent = `${arena.icon} ${arena.number === 0 ? 'Training Camp' : `Arena ${arena.number}: ${arena.name}`}`;
            metaSelect.appendChild(option2);
        });
    }

    // Generate deck
    generateDeck() {
        if (!this.selectedArena) {
            alert('Por favor, selecione uma arena primeiro!');
            return;
        }

        try {
            const deck = deckGenerator.generateDeck(
                this.selectedArena.number,
                this.selectedStyle,
                this.favoriteCards
            );

            this.displayGeneratedDeck(deck);
        } catch (error) {
            console.error('Error generating deck:', error);
            alert('Erro ao gerar deck. Tente novamente.');
        }
    }

    // Display generated deck
    displayGeneratedDeck(deck) {
        const deckResult = document.getElementById('deckResult');
        const deckCards = document.getElementById('deckCards');
        const avgElixir = document.getElementById('avgElixir');
        const deckCategory = document.getElementById('deckCategory');
        const deckExplanation = document.getElementById('deckExplanation');

        // Clear previous
        deckCards.innerHTML = '';
        deckExplanation.innerHTML = '';

        // Show cards
        deck.cards.forEach(card => {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'deck-card';
            cardDiv.innerHTML = `
                <div class="deck-card-elixir">${card.elixirLabel || card.elixir}</div>
                <div class="deck-card-icon">${card.icon}</div>
                <div class="deck-card-name">${getCardName(card)}</div>
                ${getCardVariantLabel(card) ? `<div class="card-variant">${getCardVariantLabel(card)}</div>` : ''}
                <div class="deck-card-type">${this.getTypeLabel(card.type)}</div>
            `;
            deckCards.appendChild(cardDiv);
        });

        // Show stats
        avgElixir.textContent = deck.avgElixir;
        deckCategory.textContent = deck.category;

        // Show explanation
        const exp = deck.explanation;

        deckExplanation.innerHTML = `
            <div class="explanation-section">
                <h4><i class="fas fa-info-circle"></i> Visão Geral</h4>
                <p>${exp.overview}</p>
            </div>

            <div class="explanation-section">
                <h4><i class="fas fa-shield-alt"></i> Como Defender</h4>
                <ul>
                    ${exp.howToDefend.map(tip => `<li>${tip}</li>`).join('')}
                </ul>
            </div>

            <div class="explanation-section">
                <h4><i class="fas fa-rocket"></i> Como Atacar</h4>
                <ul>
                    ${exp.howToAttack.map(tip => `<li>${tip}</li>`).join('')}
                </ul>
            </div>

            <div class="explanation-section">
                <h4><i class="fas fa-fire"></i> Combos Principais</h4>
                <ul>
                    ${exp.mainCombos.map(combo => `<li>${combo}</li>`).join('')}
                </ul>
            </div>

            <div class="explanation-section">
                <h4><i class="fas fa-check-circle"></i> Pontos Fortes</h4>
                <ul>
                    ${exp.strengths.map(str => `<li>${str}</li>`).join('')}
                </ul>
            </div>

            <div class="explanation-section">
                <h4><i class="fas fa-exclamation-triangle"></i> Pontos Fracos</h4>
                <ul>
                    ${exp.weaknesses.map(weak => `<li>${weak}</li>`).join('')}
                </ul>
            </div>
        `;

        // Show result
        deckResult.style.display = 'block';
        deckResult.scrollIntoView({ behavior: 'smooth' });
    }

    // Get type label in Portuguese
    getTypeLabel(type) {
        if (currentLanguage() === 'en') return { troop: 'Troop', building: 'Building', spell: 'Spell' }[type] || type;
        const labels = {
            'troop': 'Tropa',
            'building': 'Construção',
            'spell': 'Feitiço'
        };
        return labels[type] || type;
    }

    // Save deck to profile
    saveDeck() {
        const deck = deckGenerator.generatedDeck;
        if (!deck) return;

        const savedDecks = readSavedDecks();

        const deckData = {
            id: Date.now(),
            name: `${escapeHtml(deck.category)} - ${this.selectedArena.number === 0 ? 'Training Camp' : `Arena ${this.selectedArena.number}`}`,
            arena: this.selectedArena.number,
            cards: deck.cards.map(c => c.id),
            avgElixir: deck.avgElixir,
            category: deck.category,
            savedAt: new Date().toISOString()
        };

        savedDecks.push(deckData);
        if (!writeSavedDecks(savedDecks)) { alert('Não foi possível salvar os decks neste navegador.'); return; }

        alert('Deck salvo com sucesso!');
        this.loadProfile();
    }

    // Share a stable link and a short import code.
    async shareDeck() {
        const deck = deckGenerator.generatedDeck;
        if (!deck) return;

        const ids = deck.cards.map(card => card.id);
        const code = `DR1:${ids.join(',')}`;
        const shareUrl = new URL(window.location.href);
        shareUrl.searchParams.set('deck', ids.join('-'));
        const text = `Meu deck "${deck.category}" (${deck.avgElixir} de elixir).\n` +
            `Cartas: ${deck.cards.map(card => getCardName(card)).join(', ')}\n` +
            `Código de importação: ${code}`;
        const shareData = { title: 'Meu Deck - Deck Royale', text, url: shareUrl.toString() };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                return;
            } catch (error) {
                if (error.name === 'AbortError') return;
            }
        }

        const copyText = `${shareUrl.toString()}\n\nCódigo: ${code}\n${text}`;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(copyText);
            } else {
                const field = document.createElement('textarea');
                field.value = copyText;
                field.setAttribute('readonly', '');
                field.style.position = 'fixed';
                field.style.opacity = '0';
                document.body.appendChild(field);
                field.select();
                const copied = document.execCommand('copy');
                field.remove();
                if (!copied) throw new Error('Clipboard indisponível');
            }
            alert('Link e código do deck copiados.');
        } catch {
            window.prompt('Copie este link ou código para compartilhar o deck:', copyText);
        }
    }

    promptImportDeck() {
        const value = window.prompt('Cole o link compartilhado ou o código DR1:...');
        if (value === null) return;
        try {
            this.loadDeckInput(value);
            document.getElementById('deckImportStatus').textContent = 'Deck importado com sucesso.';
        } catch (error) {
            document.getElementById('deckImportStatus').textContent = error.message;
        }
    }

    loadSharedDeckFromUrl() {
        const params = new URLSearchParams(window.location.search);
        const sharedDeck = params.get('deck');
        if (!sharedDeck) return;
        try {
            this.loadDeckInput(sharedDeck);
            document.getElementById('deckImportStatus').textContent = 'Deck do link carregado.';
        } catch (error) {
            document.getElementById('deckImportStatus').textContent = error.message;
        }
    }

    loadDeckInput(value) {
        let token = String(value || '').trim();
        if (!token) throw new Error('Informe um link ou código de deck.');

        if (/^(https?:\/\/|\.\.?\/|\/)/i.test(token) || token.includes('?')) {
            let parsedUrl;
            try {
                parsedUrl = new URL(token, window.location.href);
            } catch {
                throw new Error('O link informado não é válido.');
            }
            token = parsedUrl.searchParams.get('deck') || '';
            if (!token) throw new Error('Esse link não contém um deck compartilhado.');
        } else if (/^DR1:/i.test(token)) {
            token = token.slice(4);
        }

        if (!/^\d+(?:[\s,;.-]+\d+){7}$/.test(token)) {
            throw new Error('Use um link ou código com exatamente 8 IDs de cartas.');
        }
        const ids = token.split(/[\s,;.-]+/).map(Number);
        if (new Set(ids).size !== 8 || ids.some(id => !Number.isSafeInteger(id))) {
            throw new Error('O código precisa conter 8 cartas diferentes.');
        }

        const deck = deckGenerator.createDeckFromCardIds(ids, this.selectedStyle);
        const requiredArena = Math.max(...deck.cards.map(card => card.unlockedArena));
        const arena = ARENAS.find(item => item.number === requiredArena) || ARENAS[ARENAS.length - 1];
        this.selectArena(arena);
        this.showSection('builder');
        document.querySelectorAll('.nav-btn').forEach(button => {
            button.classList.toggle('active', button.dataset.section === 'builder');
        });
        this.displayGeneratedDeck(deck);
    }

    // Show arena tips
    showArenaTips(arenaNumber) {
        const tips = ARENA_TIPS[arenaNumber];
        const tipsContent = document.getElementById('tipsContent');

        if (!tips) {
            tipsContent.innerHTML = '<p class="empty-message">Sem dicas disponíveis para esta arena.</p>';
            return;
        }

        tipsContent.innerHTML = `
            <div class="tips-grid">
                <div class="tip-box">
                    <h4><i class="fas fa-times-circle"></i> Erros Comuns</h4>
                    <ul>
                        ${tips.commonMistakes.map(mistake => `<li>${mistake}</li>`).join('')}
                    </ul>
                </div>

                <div class="tip-box">
                    <h4><i class="fas fa-star"></i> Cartas Fortes</h4>
                    <ul>
                        ${tips.strongCards.map(card => `<li>${card}</li>`).join('')}
                    </ul>
                </div>

                <div class="tip-box">
                    <h4><i class="fas fa-chess"></i> Estratégia Recomendada</h4>
                    <p>${tips.strategy}</p>
                </div>

                <div class="tip-box">
                    <h4><i class="fas fa-users"></i> Inimigos Comuns</h4>
                    <ul>
                        ${tips.commonEnemies.map(enemy => `<li>${enemy}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `;
    }

    // Show meta decks
    showMetaDecks(arenaNumber) {
        const metaDecks = META_DECKS[arenaNumber];
        const metaDecksContainer = document.getElementById('metaDecks');

        if (!metaDecks || metaDecks.length === 0) {
            metaDecksContainer.innerHTML = '<p class="empty-message">Sem modelos de deck cadastrados para esta arena.</p>';
            return;
        }

        metaDecksContainer.innerHTML = '';

        metaDecks.forEach(metaDeck => {
            const cards = metaDeck.cards.map(cardId => CARDS.find(c => c.id === cardId)).filter(c => c);
            const avgElixir = deckGenerator.calculateAvgElixir(cards);

            const deckCard = document.createElement('div');
            deckCard.className = 'meta-deck-card';

            deckCard.innerHTML = `
                <h4>${metaDeck.name}</h4>
                <p>${metaDeck.description}</p>
                <p><strong>Dificuldade:</strong> ${metaDeck.difficulty}</p>
                <p><strong>Média de Elixir:</strong> ${avgElixir.toFixed(1)}</p>
                <div class="meta-deck-cards">
                    ${cards.map(card => `
                        <div class="meta-card-mini">
                            <div class="meta-card-icon">${card.icon}</div>
                            <div>${getCardName(card)}</div>
                            ${getCardVariantLabel(card) ? `<small class="card-variant">${getCardVariantLabel(card)}</small>` : ''}
                        </div>
                    `).join('')}
                </div>
            `;

            metaDecksContainer.appendChild(deckCard);
        });
    }

    // Initialize trainer
    initTrainer() {
        this.trainerDeck = [];
        this.renderTrainerCards();
        this.updateTrainerDeck();
    }

    renderTrainerCards() {
        const trainerCardsGrid = document.getElementById('trainerCardsGrid');
        if (!trainerCardsGrid) return;
        trainerCardsGrid.innerHTML = '';

        const query = this.normalizeCardSearch(document.getElementById('trainerSearchInput').value);
        const type = document.getElementById('trainerTypeFilter').value;
        const rarity = document.getElementById('trainerRarityFilter').value;
        const cards = CARDS.filter(card => {
            const names = [card.name, card.nameEn, getCardName(card), ...(card.aliases || [])].map(name => this.normalizeCardSearch(name));
            return (!query || names.some(name => name.includes(query))) &&
                (type === 'all' || card.type === type) &&
                (rarity === 'all' || card.rarity === rarity);
        });
        document.getElementById('trainerResultsCount').textContent = currentLanguage() === 'en'
            ? `${cards.length} of ${CARDS.length} cards`
            : `${cards.length} de ${CARDS.length} cartas`;

        if (cards.length === 0) {
            trainerCardsGrid.innerHTML = '<p class="empty-message">Nenhuma carta encontrada com esses filtros.</p>';
            return;
        }

        cards.forEach(card => {
            const cardItem = document.createElement('div');
            cardItem.className = 'card-item';
            cardItem.innerHTML = `
                <div class="card-elixir">${card.elixirLabel || card.elixir}</div>
                <div class="card-icon">${card.icon}</div>
                <div class="card-name">${getCardName(card)}</div>
                ${getCardVariantLabel(card) ? `<div class="card-variant">${getCardVariantLabel(card)}</div>` : ''}
                <div class="card-rarity">${this.getRarityLabel(card.rarity)}</div>
            `;
            cardItem.addEventListener('click', () => this.addToTrainerDeck(card));
            trainerCardsGrid.appendChild(cardItem);
        });
    }

    // Add card to trainer deck
    addToTrainerDeck(card) {
        if (this.trainerDeck.length >= 8) {
            alert('Deck já tem 8 cartas!');
            return;
        }

        if (this.trainerDeck.find(c => c.id === card.id)) {
            alert('Carta já está no deck!');
            return;
        }

        this.trainerDeck.push(card);
        this.updateTrainerDeck();
    }

    // Remove card from trainer deck
    removeFromTrainerDeck(index) {
        this.trainerDeck.splice(index, 1);
        this.updateTrainerDeck();
    }

    // Update trainer deck display
    updateTrainerDeck() {
        const trainerDeckEl = document.getElementById('trainerDeck');
        trainerDeckEl.innerHTML = '';

        for (let i = 0; i < 8; i++) {
            if (i < this.trainerDeck.length) {
                const card = this.trainerDeck[i];
                const slot = document.createElement('div');
                slot.className = 'trainer-slot-filled';
                slot.innerHTML = `
                    <button class="remove-card-btn" onclick="uiManager.removeFromTrainerDeck(${i})">×</button>
                    <div class="card-icon">${card.icon}</div>
                    <div class="card-name">${getCardName(card)}</div>
                    ${getCardVariantLabel(card) ? `<small class="card-variant">${getCardVariantLabel(card)}</small>` : ''}
                    <div class="card-elixir">${card.elixirLabel || card.elixir}</div>
                `;
                trainerDeckEl.appendChild(slot);
            } else {
                const emptySlot = document.createElement('div');
                emptySlot.className = 'empty-slot';
                emptySlot.textContent = '+';
                trainerDeckEl.appendChild(emptySlot);
            }
        }

        const analysisResult = document.getElementById('analysisResult');
        if (analysisResult) analysisResult.style.display = 'none';

        // Enable/disable analyze button
        const analyzeBtn = document.getElementById('analyzeBtn');
        analyzeBtn.disabled = this.trainerDeck.length !== 8;
    }

    // Analyze deck
    analyzeDeck() {
        if (this.trainerDeck.length !== 8) return;

        const analysis = deckGenerator.analyzeDeck(this.trainerDeck);
        const analysisResult = document.getElementById('analysisResult');

        analysisResult.innerHTML = `
            <div class="analysis-section">
                <h4><i class="fas fa-tint"></i> Estatísticas</h4>
                <p><strong>Média de Elixir:</strong> ${analysis.avgElixir}</p>
                <p><strong>Dificuldade:</strong> ${analysis.difficulty}</p>
            </div>

            ${analysis.warnings.length > 0 ? `
                <div class="analysis-section">
                    <h4><i class="fas fa-exclamation-triangle"></i> Avisos</h4>
                    ${analysis.warnings.map(w => `<div class="warning-box"><p>${w}</p></div>`).join('')}
                </div>
            ` : ''}

            ${analysis.strengths.length > 0 ? `
                <div class="analysis-section">
                    <h4><i class="fas fa-check-circle"></i> Pontos Fortes</h4>
                    ${analysis.strengths.map(s => `<div class="success-box"><p>${s}</p></div>`).join('')}
                </div>
            ` : ''}

            ${analysis.suggestions.length > 0 ? `
                <div class="analysis-section">
                    <h4><i class="fas fa-lightbulb"></i> Sugestões</h4>
                    ${analysis.suggestions.map(s => `<div class="info-box"><p>${s}</p></div>`).join('')}
                </div>
            ` : ''}
        `;

        analysisResult.style.display = 'block';
        analysisResult.scrollIntoView({ behavior: 'smooth' });
    }

    // Load profile
    loadProfile() {
        const profileArena = document.getElementById('profileArena');
        const profileDeckCount = document.getElementById('profileDeckCount');
        const savedDecksList = document.getElementById('savedDecksList');

        const savedDecks = readSavedDecks();

        profileArena.textContent = this.selectedArena
            ? `${this.selectedArena.icon} ${this.selectedArena.number === 0 ? 'Training Camp' : `Arena ${this.selectedArena.number}: ${this.selectedArena.name}`}`
            : 'Não definida';

        profileDeckCount.textContent = savedDecks.length;

        if (savedDecks.length === 0) {
            savedDecksList.innerHTML = '<p class="empty-message">Nenhum deck salvo ainda</p>';
            return;
        }

        savedDecksList.innerHTML = '';
        savedDecks.forEach(deck => {
            const deckItem = document.createElement('div');
            deckItem.className = 'saved-deck-item';

            const cards = deck.cards.map(id => CARDS.find(c => c.id === id)).filter(c => c);

            deckItem.innerHTML = `
                <div class="saved-deck-header">
                    <div class="saved-deck-name">${escapeHtml(deck.name)}</div>
                    <button class="delete-deck-btn" onclick="uiManager.deleteDeck(${deck.id})">
                        <i class="fas fa-trash"></i> Excluir
                    </button>
                </div>
                <div class="meta-deck-cards">
                    ${cards.map(card => `
                        <div class="meta-card-mini">
                            <div class="meta-card-icon">${card.icon}</div>
                        </div>
                    `).join('')}
                </div>
                <p>Elixir: ${escapeHtml(deck.avgElixir)} | ${escapeHtml(deck.category)}</p>
            `;

            savedDecksList.appendChild(deckItem);
        });
    }

    // Delete deck
    deleteDeck(deckId) {
        if (!confirm('Deseja realmente excluir este deck?')) return;

        const savedDecks = readSavedDecks();
        const filtered = savedDecks.filter(d => d.id !== deckId);
        if (!writeSavedDecks(filtered)) { alert('Não foi possível atualizar os decks neste navegador.'); return; }

        this.loadProfile();
    }
}

// Create global instance
const uiManager = new UIManager();
