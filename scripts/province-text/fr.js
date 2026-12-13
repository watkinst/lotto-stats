// The French text of the pages about each province's biggest wins, with the same keys as en.js
/** @import { AtlanticBreakdown } from '../../public/js/types.js' */
/** @import { Province, ProvinceWin } from '../province-wins.js' */
/** @import { ProvinceText } from './en.js' */
import { fitDescription, formatCount, formatDate, formatLongDate, formatMillions, formatMoney, isOnline, toTitleCase } from '../../public/js/format.js'
import { FR } from '../../public/js/text/fr.js'
import { hasCounties, MIN_PRIZE } from '../province-wins.js'

const { list } = FR

/** French puts a non-breaking space before a colon */
const NBSP = ' '

/** @type {Record<Province, string>} */
const NAMES = {
  NB: 'Nouveau-Brunswick',
  NS: 'Nouvelle-Écosse',
  PE: 'Île-du-Prince-Édouard',
  NL: 'Terre-Neuve-et-Labrador'
}

/** @type {Record<Province, string>} */
const IN = {
  NB: 'au Nouveau-Brunswick',
  NS: 'en Nouvelle-Écosse',
  PE: 'à l’Île-du-Prince-Édouard',
  NL: 'à Terre-Neuve-et-Labrador'
}

/**
 * A county's name after "comté"
 * @param {string} city e.g. 'ALBERT Co.'
 * @returns {string | null} e.g. 'd’Albert' or 'de Digby', or null for a town
 */
const ofCounty = (city) => {
  const county = / Co\.$/.test(city) && toTitleCase(city.replace(/ Co\.$/, ''))
  return county ? `${/^([AEIOUÉ]|Halifax)/.test(county) ? 'd’' : 'de '}${county}` : null
}

/**
 * A town or county, as the results give it
 * @param {string} city e.g. 'HALIFAX' or 'DIGBY Co.'
 * @returns {string} e.g. 'Halifax' or 'Comté de Digby'
 */
const placeName = (city) => {
  const county = ofCounty(city)
  return county ? `Comté ${county}` : toTitleCase(city)
}

/**
 * Where tickets were sold, after "vendu"
 * @param {AtlanticBreakdown} location
 * @returns {string} e.g. 'dans le comté de Digby', 'en ligne' or, if the results give no place, 'en Nouvelle-Écosse'
 */
const sold = (location) => {
  if (isOnline(location)) return 'en ligne'
  if (!location.city) return IN[/** @type {Province} */ (location.province)]
  const county = ofCounty(location.city)
  return county ? `dans le comté ${county}` : `à ${toTitleCase(location.city)}`
}

/**
 * @param {ProvinceWin} win
 * @returns {string} e.g. '50 millions $' or '25 000 $ par année à vie'
 */
const prizeAmount = ({ amount, paidOverTime }) => paidOverTime ?? formatMillions(amount)

/** @param {number} count @returns {string} 'valait' or 'valaient'. Zero is singular in French. */
const wereWorth = (count) => count < 2 ? 'valait' : 'valaient'

/** @type {ProvinceText} */
export const PROVINCE_FR = {
  names: NAMES,
  paths: {
    NB: 'gagnants-loterie-nouveau-brunswick/',
    NS: 'gagnants-loterie-nouvelle-ecosse/',
    PE: 'gagnants-loterie-ile-du-prince-edouard/',
    NL: 'gagnants-loterie-terre-neuve-et-labrador/'
  },
  breadcrumbs: 'Fil d’Ariane',
  home: 'Accueil',
  shortName: (province) => `Gagnants${NBSP}: ${NAMES[province]}`,

  heading: (province) => `Les plus gros lots de loterie gagnés récemment ${IN[province]}`,
  title: (province) => `Gagnants de loterie ${IN[province]}${NBSP}: gros lots récents`,
  description: ({ province, count, wins: [biggest] }) => fitDescription([
    [
      `Les plus gros lots de loterie gagnés récemment ${IN[province]}, dont ${prizeAmount(biggest)} (${biggest.game}).`,
      `Les plus gros lots récents ${IN[province]}, dont ${prizeAmount(biggest)} (${biggest.game}).`
    ],
    [
      `Voyez les ${formatCount(count)} lots de ${formatMoney(MIN_PRIZE)} ou plus et où les billets ont été vendus.`,
      `Voyez les ${formatCount(count)} lots de ${formatMoney(MIN_PRIZE)} ou plus.`,
      'Voyez où les billets ont été vendus.'
    ]
  ]),
  intro: ({ province, wins, newest: [latest], count, millions, hundredThousands, online }, since) => {
    const [biggest] = wins
    const equals = wins.filter(({ amount }) => amount === biggest.amount).length
    const ticket = `un billet vendu ${sold(biggest.location)} pour le tirage du ${formatLongDate(biggest.date)}`
    return [
      equals === 1
        ? `Le plus gros lot de loterie gagné ${IN[province]} dans nos résultats est de ${prizeAmount(biggest)} (${biggest.game}). Il a été gagné avec ${ticket}.`
        : `Le plus gros lot de loterie gagné ${IN[province]} dans nos résultats est de ${prizeAmount(biggest)}. Ce montant a été gagné ${formatCount(equals)} fois, la dernière (${biggest.game}) avec ${ticket}.`,
      `Depuis le ${formatDate(since)}, les billets vendus dans la province ont gagné ${formatCount(count)} ${count < 2 ? 'lot' : 'lots'} de ${formatMoney(MIN_PRIZE)} ou plus${NBSP}: ${formatCount(hundredThousands)} ${wereWorth(hundredThousands)} ${formatMoney(100_000)} ou plus, et ${formatCount(millions)} ${wereWorth(millions)} ${formatMillions(1_000_000)} ou plus. ${formatCount(online)} des billets gagnants ${online < 2 ? 'a été acheté' : 'ont été achetés'} en ligne.`,
      `Le plus récent est un lot de ${prizeAmount(latest)} (${latest.game}), gagné le ${formatLongDate(latest.date)} avec un billet vendu ${sold(latest.location)}.`
    ]
  },

  biggestHeading: (shown, all) => shown < all ? `Les ${formatCount(shown)} plus gros lots` : `Tous les lots de ${formatMoney(MIN_PRIZE)} ou plus`,
  biggestIntro: 'Du plus gros au plus petit. Chaque date mène aux résultats complets du tirage.',
  newestHeading: 'Les lots les plus récents',
  newestIntro: 'Du plus récent au plus ancien, tous jeux confondus.',
  tableLabel: (heading) => `Tableau${NBSP}: ${heading}`,
  game: 'Jeu',
  prize: 'Lot',
  amount: 'Montant',
  draw: 'Tirage',
  soldIn: 'Lieu de vente',
  online: 'En ligne',
  noPlace: 'Lieu non précisé',
  placeName,

  placesHeading: 'Où les billets gagnants ont été vendus',
  placesIntro: ({ province, count, online, places }) => {
    const unknown = count - online - places.reduce((sum, place) => sum + place.count, 0)
    const [first, second] = places
    const most = first.count > (second?.count ?? 0) ? ` ${placeName(first.location.city ?? '')} arrive en tête, avec ${formatCount(first.count)}.` : ''
    return `Les endroits ${IN[province]} où des commerces ont vendu des billets gagnant ${formatMoney(MIN_PRIZE)} ou plus.${hasCounties(places) ? ' Les résultats ne donnent parfois que le comté.' : ''}${most}${unknown ? ` Les résultats ne précisent aucun lieu pour ${formatCount(unknown)} ${unknown === 1 ? 'billet' : 'billets'}.` : ''}`
  },
  place: (places) => hasCounties(places) ? 'Ville ou comté' : 'Localité',
  winningTickets: 'Billets gagnants',
  biggestWin: 'Plus gros lot',

  aboutHeading: 'À propos de ces lots',
  about: (since, annuity) => [
    `Ce sont les plus gros lots des résultats que nous avons, et non de tous les temps. Ces résultats remontent ${since.map(({ from, games }, i) => `${i && i === since.length - 1 ? 'et ' : ''}au ${formatDate(from)} pour ${list(games.map(({ name }) => name))}`).join(', ')}. Les nouveaux lots s’ajoutent après chaque tirage.`,
    'Les résultats indiquent où un billet gagnant a été vendu, et non qui a gagné ni où cette personne habite. Quand plus d’un billet gagne un lot, le montant est celui que chacun a reçu.',
    ...annuity ? [`Le lot de ${annuity.paidOverTime} est classé selon sa valeur en argent dans les résultats, soit ${formatMoney(annuity.amount)}.`] : []
  ],
  random: `Chaque tirage est aléatoire${NBSP}: un endroit qui a vendu un billet gagnant n’est pas plus chanceux qu’un autre.`,

  moreHeading: 'Autres gagnants et résultats',
  link: (province) => `Les plus gros lots récents ${IN[province]}`,
  gameLink: (game) => `Derniers numéros ${game.french.of}`,
  disclaimer: 'Non officiel. Vérifiez toujours votre billet auprès de la Société des loteries de l’Atlantique ou d’un détaillant.',

  homeNav: 'Gagnants',
  homeHeading: 'Les plus gros lots récents par province',
  homeBiggest: (win) => `${prizeAmount(win)} (${win.game}), billet vendu ${sold(win.location)}, le ${formatDate(win.date)}.`,
  gameNav: 'Les plus gros lots par province, tous jeux confondus'
}
