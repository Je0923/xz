class HandEvaluator {
    static evaluate(cards) {
        if (cards.length < 5) {
            throw new Error('Need at least 5 cards to evaluate a hand');
        }

        const bestHand = this.findBestHand(cards);
        return bestHand;
    }

    static findBestHand(cards) {
        if (cards.length === 5) {
            return this.evaluateFiveCards(cards);
        }

        let bestHand = null;
        const combinations = this.getCombinations(cards, 5);

        for (const combo of combinations) {
            const hand = this.evaluateFiveCards(combo);
            if (!bestHand || this.compareHands(hand, bestHand) > 0) {
                bestHand = hand;
            }
        }

        return bestHand;
    }

    static evaluateFiveCards(cards) {
        const sortedCards = [...cards].sort((a, b) => b.value - a.value);
        const values = sortedCards.map(c => c.value);
        const suits = sortedCards.map(c => c.suit);

        const isFlush = suits.every(s => s === suits[0]);
        const isStraight = this.checkStraight(values);
        const valueCounts = this.getValueCounts(values);
        const counts = Object.values(valueCounts).sort((a, b) => b - a);

        let handRank, kickers;

        if (isFlush && isStraight) {
            if (values[0] === 14 && values[1] === 13) {
                handRank = GameConfig.HAND_RANKINGS.ROYAL_FLUSH;
                kickers = values;
            } else {
                handRank = GameConfig.HAND_RANKINGS.STRAIGHT_FLUSH;
                kickers = [isStraight === 'wheel' ? 5 : values[0]];
            }
        } else if (counts[0] === 4) {
            handRank = GameConfig.HAND_RANKINGS.FOUR_OF_A_KIND;
            const quadValue = this.getValueWithCount(valueCounts, 4);
            const kicker = this.getValueWithCount(valueCounts, 1);
            kickers = [quadValue, kicker];
        } else if (counts[0] === 3 && counts[1] === 2) {
            handRank = GameConfig.HAND_RANKINGS.FULL_HOUSE;
            const tripValue = this.getValueWithCount(valueCounts, 3);
            const pairValue = this.getValueWithCount(valueCounts, 2);
            kickers = [tripValue, pairValue];
        } else if (isFlush) {
            handRank = GameConfig.HAND_RANKINGS.FLUSH;
            kickers = values;
        } else if (isStraight) {
            handRank = GameConfig.HAND_RANKINGS.STRAIGHT;
            kickers = [isStraight === 'wheel' ? 5 : values[0]];
        } else if (counts[0] === 3) {
            handRank = GameConfig.HAND_RANKINGS.THREE_OF_A_KIND;
            const tripValue = this.getValueWithCount(valueCounts, 3);
            const remainingValues = values.filter(v => v !== tripValue);
            kickers = [tripValue, ...remainingValues];
        } else if (counts[0] === 2 && counts[1] === 2) {
            handRank = GameConfig.HAND_RANKINGS.TWO_PAIR;
            const pairs = this.getValuesWithCount(valueCounts, 2).sort((a, b) => b - a);
            const kicker = this.getValueWithCount(valueCounts, 1);
            kickers = [...pairs, kicker];
        } else if (counts[0] === 2) {
            handRank = GameConfig.HAND_RANKINGS.ONE_PAIR;
            const pairValue = this.getValueWithCount(valueCounts, 2);
            const remainingValues = values.filter(v => v !== pairValue);
            kickers = [pairValue, ...remainingValues];
        } else {
            handRank = GameConfig.HAND_RANKINGS.HIGH_CARD;
            kickers = values;
        }

        return {
            rank: handRank,
            name: GameConfig.HAND_NAMES[handRank],
            cards: sortedCards,
            kickers: kickers
        };
    }

    static checkStraight(values) {
        const sorted = [...new Set(values)].sort((a, b) => b - a);

        if (sorted.length < 5) return false;

        if (sorted[0] - sorted[4] === 4) {
            return 'normal';
        }

        if (sorted[0] === 14 && sorted[1] === 5 && sorted[2] === 4 &&
            sorted[3] === 3 && sorted[4] === 2) {
            return 'wheel';
        }

        return false;
    }

    static getValueCounts(values) {
        const counts = {};
        for (const v of values) {
            counts[v] = (counts[v] || 0) + 1;
        }
        return counts;
    }

    static getValueWithCount(valueCounts, count) {
        for (const [value, c] of Object.entries(valueCounts)) {
            if (c === count) {
                return parseInt(value);
            }
        }
        return null;
    }

    static getValuesWithCount(valueCounts, count) {
        const values = [];
        for (const [value, c] of Object.entries(valueCounts)) {
            if (c === count) {
                values.push(parseInt(value));
            }
        }
        return values;
    }

    static getCombinations(arr, size) {
        const result = [];

        function combine(start, combo) {
            if (combo.length === size) {
                result.push([...combo]);
                return;
            }

            for (let i = start; i < arr.length; i++) {
                combo.push(arr[i]);
                combine(i + 1, combo);
                combo.pop();
            }
        }

        combine(0, []);
        return result;
    }

    static compareHands(hand1, hand2) {
        if (hand1.rank !== hand2.rank) {
            return hand1.rank - hand2.rank;
        }

        for (let i = 0; i < hand1.kickers.length; i++) {
            if (hand1.kickers[i] !== hand2.kickers[i]) {
                return hand1.kickers[i] - hand2.kickers[i];
            }
        }

        return 0;
    }

    static getWinners(players, communityCards) {
        const playerHands = [];

        for (const player of players) {
            if (player.isFolded) continue;

            const allCards = [...player.hand.cards, ...communityCards];
            const bestHand = this.evaluate(allCards);

            playerHands.push({
                player: player,
                hand: bestHand
            });
        }

        if (playerHands.length === 0) return [];

        playerHands.sort((a, b) => this.compareHands(b.hand, a.hand));

        const winners = [playerHands[0]];

        for (let i = 1; i < playerHands.length; i++) {
            if (this.compareHands(playerHands[i].hand, playerHands[0].hand) === 0) {
                winners.push(playerHands[i]);
            } else {
                break;
            }
        }

        return winners;
    }

    static getHandStrength(hand) {
        const maxRank = GameConfig.HAND_RANKINGS.ROYAL_FLUSH;
        const baseStrength = (hand.rank / maxRank) * 100;

        let kickerBonus = 0;
        for (let i = 0; i < hand.kickers.length; i++) {
            kickerBonus += (hand.kickers[i] / 14) * Math.pow(0.1, i + 1);
        }

        return Math.min(baseStrength + kickerBonus * 10, 100);
    }

    static getDescription(hand) {
        const rank = hand.rank;
        const cardName = (value) => I18n.t(`card.${value}`);

        switch (rank) {
            case GameConfig.HAND_RANKINGS.ROYAL_FLUSH:
                return I18n.t('hand.royal_flush');
            case GameConfig.HAND_RANKINGS.STRAIGHT_FLUSH:
                return I18n.t('hand.straight_flush', { card: cardName(hand.kickers[0]) });
            case GameConfig.HAND_RANKINGS.FOUR_OF_A_KIND:
                return I18n.t('hand.four_kind', { card: cardName(hand.kickers[0]) });
            case GameConfig.HAND_RANKINGS.FULL_HOUSE:
                return I18n.t('hand.full_house', { card1: cardName(hand.kickers[0]), card2: cardName(hand.kickers[1]) });
            case GameConfig.HAND_RANKINGS.FLUSH:
                return I18n.t('hand.flush', { card: cardName(hand.kickers[0]) });
            case GameConfig.HAND_RANKINGS.STRAIGHT:
                return I18n.t('hand.straight', { card: cardName(hand.kickers[0]) });
            case GameConfig.HAND_RANKINGS.THREE_OF_A_KIND:
                return I18n.t('hand.three_kind', { card: cardName(hand.kickers[0]) });
            case GameConfig.HAND_RANKINGS.TWO_PAIR:
                return I18n.t('hand.two_pair', { card1: cardName(hand.kickers[0]), card2: cardName(hand.kickers[1]) });
            case GameConfig.HAND_RANKINGS.ONE_PAIR:
                return I18n.t('hand.one_pair', { card: cardName(hand.kickers[0]) });
            case GameConfig.HAND_RANKINGS.HIGH_CARD:
                return I18n.t('hand.high_card', { card: cardName(hand.kickers[0]) });
            default:
                return I18n.t('hand.unknown');
        }
    }

    static getCardName(value) {
        return I18n.t(`card.${value}`);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = HandEvaluator;
}
