// Roles enrich the category data so the generator can judge actual deck answers,
// rather than treating rarity or category labels as a measure of card strength.
const CARD_ROLE_IDS = {
    winConditions: new Set([3, 14, 20, 22, 23, 24, 40]),
    airDefenseUnits: new Set([2, 8, 17, 25, 27, 28, 29, 30, 32, 34, 35]),
    airDefenseSpells: new Set([41, 42, 43, 44, 45, 48, 49, 53]),
    splashDamage: new Set([8, 10, 12, 27, 28, 30, 38, 41, 42, 44, 45, 49, 53, 54, 58]),
    tankKillers: new Set([5, 7, 15, 21, 28, 34, 35]),
    pullBuildings: new Set([31, 32, 34, 35, 36, 38]),
    cloneSynergy: new Set([12, 17, 20, 23, 24, 29]),
    heavyTanks: new Set([3, 15, 20, 56])
};

// ===== DECK GENERATOR ENGINE =====

class DeckGenerator {
    constructor() {
        this.generatedDeck = null;
    }

    // Generate intelligent deck based on arena, style, and favorite cards
    generateDeck(arenaNumber, playStyle = null, favoriteCards = []) {
        const availableCards = this.getAvailableCards(arenaNumber);
        if (availableCards.length < 8) {
            throw new Error('Not enough cards available for this arena');
        }

        const favoriteIds = [...new Set(favoriteCards)];
        const selectedFavorites = [];
        let favoriteComposition = this.createComposition();
        favoriteIds
            .map(id => availableCards.find(card => card.id === id))
            .filter(Boolean)
            .forEach(card => {
                if (selectedFavorites.length < DECK_RULES.deckSize &&
                    this.canAddCard(card, favoriteComposition, selectedFavorites)) {
                    selectedFavorites.push(card);
                    favoriteComposition[card.category]++;
                }
            });

        // Beam search evaluates whole partial decks, keeping several promising
        // combinations alive so early choices can be corrected by later synergy.
        let beam = [{ cards: selectedFavorites, composition: favoriteComposition }];
        while (beam[0].cards.length < DECK_RULES.deckSize) {
            const expanded = [];
            beam.forEach(state => {
                availableCards.forEach(card => {
                    if (!this.canAddCard(card, state.composition, state.cards)) return;
                    const cards = [...state.cards, card];
                    const composition = { ...state.composition, [card.category]: (state.composition[card.category] || 0) + 1 };
                    const score = this.scoreDeck(cards, playStyle);
                    expanded.push({ cards, composition, score });
                });
            });

            if (expanded.length === 0) break;
            beam = this.retainDiverseStates(expanded, 56);
        }

        const completeDecks = beam.filter(state => state.cards.length === DECK_RULES.deckSize);
        if (completeDecks.length === 0) {
            throw new Error('Não foi possível montar um deck completo com as regras atuais.');
        }

        completeDecks.sort((a, b) => b.score - a.score);
        const bestScore = completeDecks[0].score;
        const finalists = completeDecks.filter(state => state.score >= bestScore - 3).slice(0, 6);
        const selectedState = finalists[Math.floor(Math.random() * finalists.length)];
        const selectedCards = selectedState.cards;
        const deckComposition = selectedState.composition;
        const avgElixir = this.calculateAvgElixir(selectedCards);
        const deckCategory = this.determineDeckArchetype(selectedCards, deckComposition, playStyle);
        const explanation = this.generateExplanation(selectedCards, deckComposition, deckCategory, playStyle);

        this.generatedDeck = {
            cards: selectedCards,
            avgElixir,
            category: deckCategory,
            explanation,
            composition: deckComposition
        };

        return this.generatedDeck;
    }

    // Rebuild a shared deck from stable card IDs.
    createDeckFromCardIds(cardIds, playStyle = null) {
        if (!Array.isArray(cardIds) || cardIds.length !== DECK_RULES.deckSize || new Set(cardIds).size !== DECK_RULES.deckSize) {
            throw new Error('O deck precisa ter 8 cartas diferentes.');
        }

        const cards = cardIds.map(id => CARDS.find(card => card.id === id));
        if (cards.some(card => !card)) {
            throw new Error('O link contém uma carta que não está nesta versão do catálogo.');
        }

        const composition = {
            tank: 0, air: 0, defense: 0, light_spell: 0,
            heavy_spell: 0, support: 0, cycle: 0, ranged: 0
        };
        cards.forEach(card => {
            if (Object.prototype.hasOwnProperty.call(composition, card.category)) {
                composition[card.category]++;
            }
        });

        const avgElixir = this.calculateAvgElixir(cards);
        const category = this.determineDeckArchetype(cards, composition, playStyle);
        this.generatedDeck = {
            cards,
            avgElixir,
            category,
            explanation: this.generateExplanation(cards, composition, category, playStyle),
            composition
        };
        return this.generatedDeck;
    }

    // Get cards available up to specific arena
    getAvailableCards(arenaNumber) {
        return CARDS.filter(card => card.unlockedArena <= arenaNumber);
    }

    createComposition() {
        return {
            tank: 0, air: 0, defense: 0, light_spell: 0,
            heavy_spell: 0, support: 0, cycle: 0, ranged: 0
        };
    }

    // Check duplicate and category limits; elixir is scored as a deck-level tradeoff.
    canAddCard(card, composition, currentDeck) {
        if (currentDeck.length >= DECK_RULES.deckSize || currentDeck.some(selected => selected.id === card.id)) return false;
        const maxAllowed = DECK_RULES.requiredCategories[card.category]?.max || 3;
        return (composition[card.category] || 0) < maxAllowed;
    }

    getCardRoles(card) {
        return {
            winCondition: CARD_ROLE_IDS.winConditions.has(card.id),
            airDefenseUnit: CARD_ROLE_IDS.airDefenseUnits.has(card.id),
            airDefenseSpell: CARD_ROLE_IDS.airDefenseSpells.has(card.id),
            splash: CARD_ROLE_IDS.splashDamage.has(card.id),
            tankKiller: CARD_ROLE_IDS.tankKillers.has(card.id),
            pullBuilding: CARD_ROLE_IDS.pullBuildings.has(card.id),
            cheapCycle: card.elixir <= 2.5,
            spell: card.type === 'spell',
            troop: card.type === 'troop',
            defensiveBuilding: card.type === 'building' && CARD_ROLE_IDS.pullBuildings.has(card.id),
            support: ['support', 'ranged', 'air'].includes(card.category)
        };
    }

    getDeckShape(cards) {
        const composition = this.createComposition();
        cards.forEach(card => { composition[card.category] = (composition[card.category] || 0) + 1; });
        const roles = cards.map(card => this.getCardRoles(card));
        const count = key => roles.filter(role => role[key]).length;
        return [
            composition.tank, composition.air, composition.defense, composition.light_spell,
            composition.heavy_spell, composition.support, composition.cycle, composition.ranged,
            Math.min(1, count('winCondition')), Math.min(2, count('airDefenseUnit')),
            Math.min(1, count('splash')), Math.min(2, count('cheapCycle'))
        ].join(':');
    }

    retainDiverseStates(states, limit) {
        states.sort((a, b) => b.score - a.score);
        const retained = [];
        const shapeCounts = new Map();
        const seenDecks = new Set();

        states.forEach(state => {
            if (retained.length >= limit) return;
            const deckKey = state.cards.map(card => card.id).sort((a, b) => a - b).join(',');
            if (seenDecks.has(deckKey)) return;
            const shape = this.getDeckShape(state.cards);
            const count = shapeCounts.get(shape) || 0;
            if (count >= 4) return;
            retained.push(state);
            seenDecks.add(deckKey);
            shapeCounts.set(shape, count + 1);
        });

        if (retained.length < limit) {
            states.forEach(state => {
                if (retained.length >= limit) return;
                const deckKey = state.cards.map(card => card.id).sort((a, b) => a - b).join(',');
                if (seenDecks.has(deckKey)) return;
                retained.push(state);
                seenDecks.add(deckKey);
            });
        }
        return retained;
    }

    scoreDeck(cards, playStyle) {
        const complete = cards.length === DECK_RULES.deckSize;
        const composition = this.createComposition();
        cards.forEach(card => { composition[card.category] = (composition[card.category] || 0) + 1; });
        const roles = cards.map(card => this.getCardRoles(card));
        const count = key => roles.filter(role => role[key]).length;
        const hasId = id => cards.some(card => card.id === id);
        const average = this.calculateAvgElixir(cards);
        const style = playStyle && PLAY_STYLES[playStyle] ? PLAY_STYLES[playStyle] : null;
        const targetRange = style ? style.avgElixirRange : [3.0, 4.0];
        const idealAverage = (targetRange[0] + targetRange[1]) / 2;
        let score = 0;

        // Core card-category coverage; extra cards in the same role have lower value.
        Object.entries(DECK_RULES.requiredCategories).forEach(([category, rules]) => {
            const present = composition[category] || 0;
            score += Math.min(present, rules.min) * 7;
            if (present > rules.min) score += Math.min(present - rules.min, 1) * 1.5;
            if (complete && present < rules.min) score -= (rules.min - present) * 20;
            if (present > rules.max) score -= (present - rules.max) * 40;
        });

        // Tactical coverage matters more than card rarity.
        const winConditions = count('winCondition');
        const airAnswers = count('airDefenseUnit') + count('airDefenseSpell') * 0.5;
        const splashAnswers = count('splash');
        score += Math.min(winConditions, 1) * 22 + Math.min(Math.max(winConditions - 1, 0), 1) * 3;
        score += Math.min(airAnswers, 1) * 8 + Math.min(Math.max(airAnswers - 1, 0), 1) * 7;
        score += Math.min(splashAnswers, 1) * 9 + Math.min(Math.max(splashAnswers - 1, 0), 1) * 3;
        score += Math.min(count('tankKiller'), 1) * 8;
        score += Math.min(count('defensiveBuilding'), 1) * 5;
        score += Math.min(composition.heavy_spell || 0, 1) * 5;

        const cheapCards = count('cheapCycle');
        score += Math.min(cheapCards, 2) * 4 + Math.min(Math.max(cheapCards - 2, 0), 1) * 2;
        const spellCount = count('spell');
        if (spellCount >= 2) score += 5;
        if (spellCount > 3) score -= (spellCount - 3) * 7;

        const supportCount = roles.filter(role => role.support && role.troop).length;
        if (winConditions > 0 && supportCount > 0) score += 5;
        if (composition.tank > 0 && supportCount > 0) score += 3;

        // Known combos from the current card catalog.
        if (hasId(24) && composition.air >= 2) score += 8; // Lava Hound + air support
        if (hasId(23) && hasId(48)) score += 7; // Balloon + Freeze
        if (hasId(22) && cheapCards >= 2) score += 6; // Hog Rider + fast cycle
        if (hasId(22) && hasId(54)) score += 4; // Hog Rider + Earthquake
        if (hasId(40) && average <= 3.8) score += 7; // X-Bow + affordable cycle
        if (cards.some(card => CARD_ROLE_IDS.heavyTanks.has(card.id)) && supportCount >= 2) score += 5;
        if (hasId(49) && splashAnswers >= 2) score += 5; // Tornado + splash damage
        if (hasId(51) && cards.some(card => CARD_ROLE_IDS.cloneSynergy.has(card.id))) score += 6;
        if (hasId(52) && (hasId(23) || hasId(24))) score += 5; // Rage + air win condition

        if (style) {
            style.preferredCategories.forEach(category => {
                score += Math.min(composition[category] || 0, 2) * 2;
            });
        }

        // Judge elixir after the deck has a meaningful shape; keep costly decks possible
        // when their win condition and support justify the tradeoff.
        if (cards.length >= 4) score -= Math.abs(average - idealAverage) * (complete ? 9 : 4);
        if (complete) {
            if (average < targetRange[0]) score -= (targetRange[0] - average) * 10;
            if (average > targetRange[1]) score -= (average - targetRange[1]) * 14;
            if (average < DECK_RULES.minElixirAvg) score -= (DECK_RULES.minElixirAvg - average) * 20;
            if (average > DECK_RULES.maxElixirAvg) score -= (average - DECK_RULES.maxElixirAvg) * 20;
            if (winConditions === 0) score -= 38;
            if (airAnswers < 1) score -= 20;
            else if (airAnswers < 2) score -= 7;
            if (splashAnswers === 0) score -= 8;
            if (spellCount === 0) score -= 18;
            if (count('troop') < 4) score -= 8;
        }

        return score;
    }

    // Calculate average elixir cost
    calculateAvgElixir(cards) {
        if (cards.length === 0) return 0;
        const total = cards.reduce((sum, card) => {
            const options = card.elixirOptions;
            const cost = Array.isArray(options) && options.length
                ? options.reduce((optionSum, value) => optionSum + value, 0) / options.length
                : card.elixir;
            return sum + cost;
        }, 0);
        return Math.round((total / cards.length) * 10) / 10;
    }

    // Determine deck archetype
    determineDeckArchetype(cards, composition, playStyle) {
        const avgElixir = this.calculateAvgElixir(cards);
        const has = id => cards.some(card => card.id === id);

        if (has(40)) return "Cerco com X-Besta";
        if (has(22) && avgElixir <= 3.8) return "Ciclo de Pressão";
        if (has(24) && composition.air >= 2) return "Beatdown Aéreo";
        if (avgElixir >= 4.2 && cards.some(card => CARD_ROLE_IDS.heavyTanks.has(card.id))) {
            return "Beatdown Pesado";
        }

        if (avgElixir <= 3.2 && composition.cycle >= 1) {
            return "Ciclo Rápido";
        }

        if (composition.defense >= 1 && composition.ranged >= 2) {
            return "Controle Defensivo";
        }

        if (composition.air >= 2) {
            return "Ataque Aéreo";
        }

        if (playStyle === 'aggressive') {
            return "Pressão Constante";
        }

        if (playStyle === 'control') {
            return "Controle Estratégico";
        }

        if (composition.support >= 3) {
            return "Suporte Versátil";
        }

        return "Deck Balanceado";
    }

    // Generate detailed explanation
    generateExplanation(cards, composition, category, playStyle) {
        const winConditions = cards.filter(card => this.getCardRoles(card).winCondition);
        const airDefenders = cards.filter(card => {
            const roles = this.getCardRoles(card);
            return roles.airDefenseUnit || roles.airDefenseSpell;
        });
        const pullBuildings = cards.filter(card => this.getCardRoles(card).pullBuilding);
        const spells = cards.filter(c => c.type === 'spell');
        const support = cards.filter(card => this.getCardRoles(card).support && card.type === 'troop');

        const explanation = {
            overview: this.generateOverview(category, playStyle),
            howToDefend: this.generateDefenseStrategy(pullBuildings, airDefenders, spells),
            howToAttack: this.generateAttackStrategy(winConditions, support, spells, category),
            mainCombos: this.generateCombos(cards, winConditions, support),
            strengths: this.generateStrengths(composition, category, cards),
            weaknesses: this.generateWeaknesses(composition, category, cards)
        };

        return explanation;
    }

    generateOverview(category, playStyle) {
        const overviews = {
            "Beatdown Pesado": "Este deck foca em construir grandes pushes com tanques resistentes. Defenda no início e crie uma avalanche de tropas no final.",
            "Ciclo Rápido": "Deck de ciclo veloz que mantém pressão constante. Use cartas baratas para ciclar rapidamente e surpreender o oponente.",
            "Ciclo de Pressão": "Pressione com o Montador de Porcos e use cartas baratas para voltar rapidamente à sua condição de vitória.",
            "Cerco com X-Besta": "Proteja a X-Besta com respostas defensivas e cartas de ciclo. Procure encaixar a construção quando tiver vantagem de elixir.",
            "Beatdown Aéreo": "Monte o avanço com o Lava Hound e acrescente tropas aéreas para obrigar o oponente a dividir as respostas.",
            "Controle Defensivo": "Defenda com eficiência e contra-ataque no momento certo. Controle o ritmo da partida.",
            "Ataque Aéreo": "Domine os céus! Use tropas aéreas para evitar defesas terrestres e causar dano direto.",
            "Pressão Constante": "Nunca dê descanso ao oponente. Ataque incessantemente e force erros.",
            "Controle Estratégico": "Cada jogada conta. Controle o campo de batalha com precisão cirúrgica.",
            "Suporte Versátil": "Deck adaptável com múltiplas opções de resposta para qualquer situação.",
            "Deck Balanceado": "Equilíbrio perfeito entre ataque e defesa. Versátil e confiável."
        };

        return overviews[category] || "Deck equilibrado com boas opções de ataque e defesa.";
    }

    generateDefenseStrategy(pullBuildings, airDefenders, spells) {
        let strategy = [];

        if (pullBuildings.length > 0) {
            strategy.push(`Use ${getCardName(pullBuildings[0])} para puxar tropas que avancem pelo chão e ganhar tempo.`);
        }

        if (airDefenders.length > 0) {
            const names = airDefenders.slice(0, 2).map(card => getCardName(card)).join(' e ');
            strategy.push(`${names} ajudam a responder a tropas aéreas; preserve pelo menos uma resposta para o ataque principal do oponente.`);
        } else {
            strategy.push("Defesa aérea limitada: evite gastar todas as tropas de longo alcance antes de identificar as ameaças do oponente.");
        }

        if (spells.length > 0) {
            const areaSpell = spells.find(card => this.getCardRoles(card).splash);
            if (areaSpell) {
                strategy.push(`Guarde ${getCardName(areaSpell)} para remover tropas agrupadas ou apoiar uma defesa importante.`);
            } else {
                strategy.push(`Use ${getCardName(spells[0])} pelo efeito específico do feitiço; não gaste a carta apenas para ciclar.`);
            }
        }

        strategy.push("Sempre defenda com vantagem de elixir. Nunca gaste demais.");

        return strategy;
    }

    generateAttackStrategy(winConditions, support, spells, category) {
        let strategy = [];

        if (winConditions.length > 0) {
            const mainCard = winConditions[0];
            strategy.push(`Use ${getCardName(mainCard)} como condição principal de vitória; tente jogá-la depois de defender ou quando o oponente estiver sem elixir.`);
            const supportCard = support.find(card => card.id !== mainCard.id);
            if (supportCard) {
                strategy.push(`Apoie o avanço com ${getCardName(supportCard)}, sem comprometer elixir demais no mesmo push.`);
            }
        } else {
            strategy.push("O catálogo não identifica uma condição de vitória clara neste conjunto; pressione com contra-ataques curtos e evite pushes caros.");
        }

        if (category === "Ciclo Rápido" || category === "Ciclo de Pressão") {
            strategy.push("Use cartas baratas para voltar à sua condição de vitória e pressione quando a resposta do oponente estiver fora do ciclo.");
        }

        if (spells.length >= 2) {
            strategy.push("Use os feitiços para remover a defesa certa ou garantir dano quando a torre estiver ao alcance.");
        }

        strategy.push("Aproveite vantagens de elixir para pushes decisivos.");

        return strategy;
    }

    generateCombos(cards, winConditions, support) {
        let combos = [];

        const has = id => cards.some(card => card.id === id);
        const airSupport = cards.find(card => card.category === 'air' && card.id !== 24);
        const areaSupport = cards.find(card => this.getCardRoles(card).splash && card.id !== 49);

        if (has(24) && airSupport) combos.push(`Cão de Lava + ${getCardName(airSupport)}: monte a pressão aérea atrás do tanque voador.`);
        if (has(23) && has(48)) combos.push("Balão + Congelamento: use o feitiço apenas quando ele puder abrir uma janela real para o Balão.");
        if (has(22) && has(54)) combos.push("Montador de Porcos + Terremoto: pressione construções defensivas e acompanhe o ciclo do oponente.");
        if (has(40)) {
            const cheap = cards.find(card => card.elixir <= 2.5 && card.id !== 40);
            if (cheap) combos.push(`X-Besta + ${getCardName(cheap)}: use a carta barata para defender enquanto a X-Besta mantém pressão.`);
        }
        if (has(49) && areaSupport) combos.push(`Tornado + ${getCardName(areaSupport)}: agrupe tropas para aproveitar o dano em área.`);
        if (has(51)) {
            const cloneTarget = cards.find(card => CARD_ROLE_IDS.cloneSynergy.has(card.id));
            if (cloneTarget) combos.push(`Clone + ${getCardName(cloneTarget)}: procure uma janela segura, pois tropas clonadas são frágeis a dano em área.`);
        }
        if (winConditions.length > 0 && support.length > 0 && combos.length < 2) {
            const supportCard = support.find(card => card.id !== winConditions[0].id);
            if (supportCard) combos.push(`${getCardName(winConditions[0])} + ${getCardName(supportCard)}: condição de vitória com suporte para atravessar a defesa.`);
        }

        if (combos.length === 0) {
            const spells = cards.filter(card => card.type === 'spell');
            if (spells.length > 0 && winConditions.length > 0) {
                combos.push(`Combine ${getCardName(spells[0])} com ${getCardName(winConditions[0])} quando a defesa inimiga estiver vulnerável.`);
            } else if (spells.length > 0) {
                combos.push(`Use ${getCardName(spells[0])} para apoiar uma defesa e iniciar um contra-ataque.`);
            } else {
                combos.push("Defenda primeiro e transforme as tropas sobreviventes em um contra-ataque.");
            }
        }

        return combos;
    }

    generateStrengths(composition, category, cards) {
        let strengths = [];
        const roles = cards.map(card => this.getCardRoles(card));
        const count = key => roles.filter(role => role[key]).length;

        if (cards.some(card => this.getCardRoles(card).pullBuilding)) {
            strengths.push("Tem uma construção para ajudar a controlar pushes terrestres");
        }

        if (count('airDefenseUnit') + count('airDefenseSpell') * 0.5 >= 2) strengths.push("Conta com várias respostas contra tropas aéreas");
        if (count('splash') >= 1) strengths.push("Tem dano em área para lidar com grupos de tropas");
        if (count('winCondition') >= 1) strengths.push("Condição de vitória identificada: o plano ofensivo do deck é mais claro");

        if (count('cheapCycle') >= 2) strengths.push("Duas ou mais cartas baratas ajudam a ciclar e responder com agilidade");

        if (composition.heavy_spell >= 1) {
            strengths.push("Feitiço pesado para eliminar defesas chave");
        }

        if (category === "Deck Balanceado") {
            strengths.push("Versatilidade para adaptar-se a qualquer oponente");
        }

        if (strengths.length === 0) {
            strengths.push("Bom potencial de dano");
            strengths.push("Cartas sinérgicas");
        }

        return strengths;
    }

    generateWeaknesses(composition, category, cards) {
        let weaknesses = [];
        const roles = cards.map(card => this.getCardRoles(card));
        const count = key => roles.filter(role => role[key]).length;
        const airAnswers = count('airDefenseUnit') + count('airDefenseSpell') * 0.5;
        const winConditions = count('winCondition');
        const avgElixir = this.calculateAvgElixir(cards);
        const airUnits = cards.filter(card => this.getCardRoles(card).airDefenseUnit);

        if (airAnswers < 2) {
            const keyAirUnit = airUnits[0];
            weaknesses.push(keyAirUnit
                ? `Poucas respostas contra ataques aéreos; preserve ${getCardName(keyAirUnit)} para as ameaças que também voam.`
                : "Poucas respostas confiáveis contra ataques aéreos; este deck depende principalmente dos feitiços.");
        }

        if (winConditions === 0) {
            weaknesses.push("O deck não tem uma condição de vitória identificada no catálogo atual.");
        }

        if (!composition.heavy_spell || composition.heavy_spell === 0) {
            weaknesses.push("Sem feitiço pesado: pode ser mais difícil remover construções ou tropas de suporte resistentes.");
        }

        if (avgElixir > 4.2) weaknesses.push("Custo médio alto: evite gastar várias cartas caras na mesma jogada.");

        if (category === "Ciclo Rápido" && composition.tank === 0) {
            weaknesses.push("Frágil contra beatdown pesado");
        }

        if (weaknesses.length === 0) {
            weaknesses.push("Requer prática para dominar");
        }

        return weaknesses;
    }

    // Analyze user-built deck
    analyzeDeck(cards) {
        if (cards.length !== 8) {
            return { valid: false, message: "Deck precisa ter exatamente 8 cartas" };
        }

        const analysis = {
            valid: true,
            warnings: [],
            strengths: [],
            weaknesses: [],
            suggestions: [],
            avgElixir: this.calculateAvgElixir(cards),
            difficulty: "Médio"
        };

        // Count categories
        const composition = {
            tank: 0, air: 0, defense: 0, light_spell: 0,
            heavy_spell: 0, support: 0, cycle: 0, ranged: 0
        };

        cards.forEach(card => {
            composition[card.category]++;
        });

        // Check for issues
        if (composition.air === 0) {
            analysis.warnings.push("⚠️ Pouca defesa aérea - Vulnerável a Balão, Lava Hound");
            analysis.suggestions.push("Adicione: Arqueiras, Mosqueteira ou Bebê Dragão");
        }

        if (composition.defense === 0) {
            analysis.warnings.push("⚠️ Sem construção defensiva - Difícil controlar pushes");
            analysis.suggestions.push("Adicione: Canhão, Torre Tesla ou Torre Inferno");
        }

        if (composition.light_spell === 0 && composition.heavy_spell === 0) {
            analysis.warnings.push("⚠️ Sem feitiços - Indefeso contra enxames");
            analysis.suggestions.push("Adicione: Flechas, Zap ou Bola de Fogo");
        }

        if (analysis.avgElixir > 4.5) {
            analysis.warnings.push("⚠️ Elixir muito alto - Difícil de ciclar");
            analysis.suggestions.push("Substitua cartas caras por: Esqueletos, Goblins ou Espíritos");
        }

        if (analysis.avgElixir < 2.8) {
            analysis.warnings.push("⚠️ Elixir muito baixo - Falta poder de ataque");
            analysis.suggestions.push("Adicione um tanque: Gigante, Cavaleiro ou Valquíria");
        }

        if (composition.tank === 0) {
            analysis.warnings.push("⚠️ Sem tanque - Difícil montar pushes fortes");
            analysis.suggestions.push("Adicione: Gigante, Cavaleiro ou Valquíria");
        }

        // Strengths
        if (composition.defense >= 1) {
            analysis.strengths.push("✓ Boa estrutura defensiva");
        }
        if (composition.air >= 1) {
            analysis.strengths.push("✓ Defesa aérea presente");
        }
        if (analysis.avgElixir >= 3.0 && analysis.avgElixir <= 4.0) {
            analysis.strengths.push("✓ Média de elixir balanceada");
        }
        if (composition.light_spell >= 1) {
            analysis.strengths.push("✓ Tem feitiço leve para enxames");
        }

        // Determine difficulty
        if (analysis.avgElixir <= 3.3 && composition.cycle >= 1) {
            analysis.difficulty = "Difícil";
        } else if (composition.tank >= 2 && analysis.avgElixir >= 4.0) {
            analysis.difficulty = "Médio";
        } else if (analysis.warnings.length === 0) {
            analysis.difficulty = "Fácil";
        }

        // Overall assessment
        if (analysis.warnings.length === 0) {
            analysis.strengths.push("✓ Deck bem estruturado!");
        }

        return analysis;
    }
}

// Create global instance
const deckGenerator = new DeckGenerator();
