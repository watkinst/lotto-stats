// Types for the proxy's responses, used in JSDoc comments only. Fields this app doesn't use are left out.

/**
 * @typedef {object} AtlanticBreakdown Where in Atlantic Canada a prize was won
 * @property {string | null} city A city or county, or 'www.alc.ca' for online tickets
 * @property {string} province Province code, e.g. 'NS'
 * @property {boolean} online
 * @property {number} number_of_prizes
 */

/**
 * @typedef {object} PrizePayout
 * @property {string} type Prize level, e.g. 'LottoMax_6of7Bonus'
 * @property {number} number_of_prizes Winners across Canada, or in Atlantic Canada for Atlantic games
 * @property {number} prize_value Amount each winner receives, in dollars. For a prize paid over time, its cash value.
 * @property {string | null} [guaranteed_prize_english] How a prize paid over time is paid, e.g. '$1,000 a day for life'
 * @property {string | null} [guaranteed_prize_french] The same in French, e.g. '1 000 $ par jour à vie'
 * @property {string | null} [guaranteed_prize_type] e.g. 'DailyGrand_Annuity' or 'DailyGrand_Cash'
 * @property {AtlanticBreakdown[] | null} atlantic_breakdowns
 */

/**
 * @typedef {object} PromotionalDraw An extra draw with its own numbers, e.g. Maxmillions or a Daily Grand Bonus Draw
 * @property {string[]} winning_numbers
 * @property {PrizePayout[]} prize_payouts
 */

/**
 * @typedef {object} GuaranteedDraw A draw won by the selection number printed on a ticket, e.g. Lotto 6/49's Gold Ball draw
 * @property {string} winning_number e.g. '0837821903'
 * @property {PrizePayout[]} prize_payouts
 */

/**
 * @typedef {object} NextDraw
 * @property {string} draw_date ISO 8601, in Atlantic time
 * @property {number} jackpot The jackpot, or for Lotto 6/49, the Gold Ball jackpot
 * @property {number | null} [classic_jackpot] Lotto 6/49's Classic draw jackpot
 * @property {number | null} [standard_balls] White balls in Lotto 6/49's next Gold Ball draw
 * @property {number | null} [jackpot_balls] Gold balls in Lotto 6/49's next Gold Ball draw
 * @property {string | null} [guaranteed_prize_english] A top prize paid over time, e.g. '$1,000 a day for life'
 * @property {string | null} [guaranteed_prize_french] The same in French, e.g. '1 000 $ par jour à vie'
 */

/**
 * @typedef {object} Draw
 * @property {string} game
 * @property {string} draw_date ISO 8601, in Atlantic time
 * @property {{ winning_numbers: string[], bonus_number: string | null, prize_payouts: PrizePayout[], tag?: string | null, tag_prize_payouts?: PrizePayout[] | null }} draw
 *   tag: the night's six-digit Tag number, and tag_prize_payouts its prizes, shared by every game drawn that night
 * @property {PromotionalDraw[] | null} promotional_draws
 * @property {GuaranteedDraw[] | null} [guaranteed_draws]
 * @property {NextDraw | null} next_draw
 */

export {}
