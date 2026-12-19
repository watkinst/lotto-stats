// The site's text in French. It must have every key en.js has, which the type check enforces.
//
// Canadian French typography: a non-breaking space ( ) before a colon and in “ ” quotes, and no space before
// ? ! or ;. Game names take their article from games.js (e.g. 'du Lotto Max', 'de Grande Vie').
/** @import { Game, PrizeDrawType } from '../games.js' */
/** @import { SimulationResults } from '../simulation.js' */
/** @import { Text } from './en.js' */
import { fitDescription, formatCount, formatOdds, formatYears, SITE_NAME, withSiteName } from '../format.js'
import { tierProbability } from '../lotto.js'

const NBSP = ' '
const ALC = 'la Société des loteries de l’Atlantique'

/**
 * Joins words into a list
 * @param {readonly string[]} words
 * @returns {string} e.g. 'A, B et C'
 */
const list = (words) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} et ${words.at(-1)}`

/**
 * Counts draws of one kind
 * @param {PrizeDrawType} kind
 * @param {number} count
 * @returns {string} e.g. '6 tirages Maxmillions'
 */
const drawCount = (kind, count) => `${formatCount(count)} ${count === 1 ? kind.drawName : kind.drawNamePlural}`

/**
 * The bonus number with its article
 * @param {Game} game
 * @param {'un' | 'le'} article
 * @returns {string} e.g. 'un Grand Numéro' or 'le numéro complémentaire'
 */
const bonus = (game, article) => `${article} ${game.bonusName}`

/**
 * @param {Game} game
 * @returns {string} e.g. 'les 5 numéros et un Grand Numéro'
 */
const allNumbers = (game) => `les ${game.pickCount} numéros${game.bonus.kind === 'separate' ? ` et ${bonus(game, 'un')}` : ''}`

/**
 * @param {Game} game
 * @returns {string} e.g. '1 sur 13 983 816'
 */
const jackpotOdds = (game) => formatOdds(tierProbability(game, game.tiers[0]))

/**
 * @param {Game} game
 * @returns {string} e.g. 'du Lotto Max'
 */
const of = (game) => game.french.of

/**
 * A draw's winning numbers, with the bonus number named
 * @param {Game} game
 * @param {readonly number[]} numbers
 * @param {number | null} bonus
 * @returns {string} e.g. '2, 4, 13, 24, 25, 41, 42 et numéro complémentaire 18'
 */
const drawNumbers = (game, numbers, bonus) =>
  bonus === null ? list(numbers.map(String)) : `${numbers.join(', ')} et ${game.bonusName} ${bonus}`

/** @type {Text} */
export const FR = {
  language: 'Français',
  siteName: SITE_NAME,
  tagline: 'Résultats, statistiques et probabilités non officiels des loteries vendues au Canada atlantique',
  list,
  allNumbers,
  jackpotOdds,

  page: {
    skipLink: 'Aller au contenu',
    sectionsNav: 'Sections',
    languageNav: 'Langue',
    notAffiliated: `Ni affilié à ${ALC}, ni approuvé par elle. Jouez de façon responsable.`,
    siteNav: 'Site',
    backToSite: 'Retour à Lotto Stats',
    guides: 'Guides',
    moreGuides: 'Autres guides',
    updated: 'Mis à jour le',
    contact: 'Pour me joindre',
    sourceCode: 'Code source',
    proxy: 'Proxy de l’API de la Société des loteries de l’Atlantique',
    advertisement: 'Publicité',
    ogLocale: 'fr_CA'
  },

  prosePages: {
    privacy: {
      name: 'Politique de confidentialité',
      path: 'confidentialite.html',
      title: withSiteName('Politique de confidentialité'),
      description: 'Comment Lotto Stats traite vos renseignements, dont les numéros enregistrés dans votre navigateur et les témoins utilisés par Google pour ses publicités.'
    },
    about: {
      name: 'À propos',
      path: 'a-propos.html',
      title: 'À propos de Lotto Stats',
      description: `Qui fait Lotto Stats, d’où viennent ses résultats de loterie, en quoi il est indépendant de ${ALC} et comment le joindre.`
    },
    odds: {
      name: 'Ce que veulent vraiment dire les probabilités de la loterie',
      path: 'probabilites-loterie.html',
      title: withSiteName('Ce que veulent vraiment dire les probabilités de la loterie'),
      description: 'D’où viennent les probabilités de la loterie, comment les lire, et les chances de gagner au Lotto Max, au Lotto 6/49, à Grande Vie et à l’Atlantic 49.'
    },
    jackpot: {
      name: 'Combien de temps faudrait-il pour gagner le gros lot?',
      path: 'combien-de-temps-pour-gagner-le-gros-lot.html',
      title: withSiteName('Combien de temps faudrait-il pour gagner le gros lot?'),
      description: 'Combien d’années il faut jouer, en moyenne, pour gagner le gros lot du Lotto Max, du Lotto 6/49, de Grande Vie ou de l’Atlantic 49, et pourquoi cela varie.'
    },
    hotCold: {
      name: 'Les numéros chauds et froids prédisent-ils quelque chose?',
      path: 'numeros-chauds-et-froids.html',
      title: withSiteName(`Numéros chauds et froids${NBSP}: prédisent-ils quelque chose?`),
      description: 'Ce que sont les numéros chauds et froids, pourquoi certains sortent bien plus souvent que d’autres, et pourquoi cela ne prédit pas le prochain tirage.'
    },
    compare: {
      name: `Lotto Max, Lotto 6/49, Grande Vie ou Atlantic 49${NBSP}: à quoi jouer?`,
      path: 'quelle-loterie-choisir.html',
      title: withSiteName('Lotto Max, Lotto 6/49, Grande Vie ou Atlantic 49?'),
      description: 'Les quatre loteries vendues au Canada atlantique côte à côte\u00a0: prix, jours de tirage, lots principaux, probabilités et options, et laquelle choisir.'
    },
    claim: {
      name: 'Comment réclamer un lot de loterie au Canada atlantique',
      path: 'comment-reclamer-un-lot.html',
      title: withSiteName('Comment réclamer un lot de loterie au Canada atlantique'),
      description: `Où réclamer un lot de ${ALC} selon sa valeur, les pièces d’identité à apporter, le délai d’un an et les lots non réclamés.`
    },
    quickPick: {
      name: 'Mise-éclair ou vos propres numéros?',
      path: 'mise-eclair-ou-vos-numeros.html',
      title: withSiteName('Mise-éclair ou vos propres numéros de loterie?'),
      description: 'Pourquoi une Mise-éclair et vos propres numéros ont les mêmes chances, et pourquoi des numéros populaires font plus souvent partager un gros lot.'
    },
    draws: {
      name: 'Comment se font les tirages de loterie?',
      path: 'comment-se-font-les-tirages.html',
      title: withSiteName('Comment se font les tirages du Lotto Max et du Lotto 6/49?'),
      description: 'Comment les tirages du Lotto Max, du Lotto 6/49, de Grande Vie et de l’Atlantic 49 sont faits par ordinateur, et comment vérifier qu’ils sont équitables.'
    },
    year: {
      name: 'Une année de tirages au Canada atlantique',
      path: 'une-annee-de-tirages.html',
      title: withSiteName('Une année de tirages de loterie au Canada atlantique'),
      description: 'À quelle fréquence chaque lot principal a été gagné en un an, comment le gros lot du Lotto Max a grossi, et la part des lots du Canada atlantique.'
    },
    taxes: {
      name: 'Les gains de loterie sont-ils imposables au Canada?',
      path: 'gains-de-loterie-et-impot.html',
      title: withSiteName('Les gains de loterie sont-ils imposables au Canada?'),
      description: 'Pourquoi les lots de loterie ne sont pas imposés au Canada, ce qui l’est une fois que vous avez gagné, et ce qu’il faut savoir sur les dons et les groupes.'
    }
  },

  notFound: {
    heading: 'Page introuvable',
    intro: `Il n’y a aucune page à cette adresse. Elle a peut-être été mal saisie, ou la page a été déplacée. Essayez l’une de celles-ci${NBSP}:`,
    nav: 'Pages en français',
    home: 'Accueil'
  },

  home: {
    title: withSiteName('Résultats de loterie au Canada atlantique'),
    description: (games) => `Numéros gagnants, probabilités et statistiques non officiels${NBSP}: ${list(games.map(game => game.name))}. Vérifiez vos billets et essayez le simulateur.`,
    imageAlt: `Lotto Stats${NBSP}: résultats, probabilités et statistiques de loterie au Canada atlantique`,
    gamesNav: 'Jeux',
    featuresNav: 'Ce que vous pouvez faire',
    guidesNav: 'Guides',
    heading: 'Résultats, probabilités et statistiques de loterie au Canada atlantique',
    intro: 'Résultats, statistiques et probabilités non officiels des loteries vendues au Canada atlantique. Comparez vos numéros aux tirages passés, voyez combien de fois chaque numéro sort et découvrez combien de temps un joueur simulé attendrait avant de gagner un gros lot.',
    chooseGame: 'Choisissez un jeu',
    drawn: 'Tirages',
    jackpotOdds: 'Probabilité du gros lot',
    /** @param {string} date e.g. 'ven. 11 déc.' */
    nextDraw: (date) => `Prochain tirage le ${date}`,
    seeResults: 'Voir les résultats',
    features: [
      { name: 'Voir les derniers numéros gagnants', description: 'Les numéros gagnants et le prochain gros lot, y compris les tirages supplémentaires comme les Maxmillions, les MaxPlus et le tirage Boule d’or du Lotto 6/49.' },
      { name: 'Vérifier vos billets', description: 'Vérifiez un billet pour n’importe quel tirage récent, ou voyez ce que vos numéros auraient gagné à chacun des tirages dont la Société des loteries de l’Atlantique publie les résultats.' },
      { name: 'Lancer le simulateur de tirages', description: 'Jouez vos numéros à des millions de tirages simulés jusqu’à ce qu’ils gagnent le gros lot, avec la probabilité exacte de chaque lot. Puis partagez le résultat.' },
      { name: 'Explorer les statistiques', description: 'Combien de fois chaque numéro a été tiré, les numéros chauds et froids, les lots gagnés et les endroits du Canada atlantique où les plus gros ont été gagnés.' }
    ],
    responsibly: 'Chaque tirage est aléatoire, donc les statistiques décrivent le passé plutôt qu’elles ne prédisent l’avenir. Jouez de façon responsable.'
  },

  gamePage: (game, jackpot = null, latest = null) => {
    const ogTitle = jackpot
      ? `Numéros gagnants ${of(game)} et ${jackpot.goldBall ? `Boule d’or de ${jackpot.amount}` : `gros lot de ${jackpot.amount}`}`
      : `Numéros gagnants ${of(game)}, probabilités et statistiques`
    const jackpotName = jackpot && (jackpot.goldBall ? `gros lot de la Boule d’or de ${jackpot.amount}` : `gros lot de ${jackpot.amount}`)

    return {
      title: withSiteName(ogTitle),
      description: fitDescription([
        [latest ? `Numéros gagnants du ${latest.date}${NBSP}: ${drawNumbers(game, latest.numbers, latest.bonus)}.` : `Numéros gagnants ${of(game)}.`],
        jackpot ? [`Prochain tirage le ${jackpot.date}${NBSP}: ${jackpotName}.`, `${jackpot.goldBall ? 'Boule d’or' : 'Gros lot'} du ${jackpot.date}${NBSP}: ${jackpot.amount}.`] : [''],
        [
          'Résultats non officiels, probabilités, statistiques, vérification de billet et simulateur.',
          'Résultats non officiels, probabilités, statistiques et simulateur.',
          'Résultats non officiels et statistiques.',
          'Non officiel.'
        ]
      ]),
      ogTitle,
      imageAlt: `${game.name}${NBSP}: numéros gagnants, probabilités, statistiques et simulateur de tirages`,
      gamesNav: 'Jeux',
      yourNumbersNav: 'Vos numéros',
      simulatorNav: 'Simulateur',
      statisticsNav: 'Statistiques',
      atlanticNav: 'Gagnants de l’Atlantique',
      faqNav: 'FAQ',
      heading: `Numéros gagnants ${of(game)}`,
      intro: `Les derniers résultats, les probabilités et les statistiques ${of(game)}, dont les tirages ont lieu chaque ${game.drawDays}.`,
      yourNumbersHeading: `Vérifiez vos numéros ${of(game)}`,
      yourNumbersIntro: `${game.description} Choisissez vos numéros ou utilisez la Mise-éclair. Ils servent à la vérification de billet, à la vérification ci-dessous et au simulateur, et sont enregistrés dans ce navigateur pour votre prochaine visite.`,
      quickPick: 'Mise-éclair',
      clear: 'Effacer',
      numbersGroup: `Numéros de 1 à ${game.maxNumber}`,
      ticketHeading: 'Vérifier un billet',
      ticketNote: 'Choisissez ci-dessus les numéros de votre billet, puis la date du tirage qui y est imprimée. Si votre billet comporte plusieurs sélections de numéros, vérifiez-les une à la fois.',
      drawDate: 'Date du tirage',
      loadingDraws: 'Chargement des tirages passés…',
      disclaimer: `Non officiel. Vérifiez toujours votre billet auprès de ${ALC} ou d’un détaillant.`,
      pastDrawsHeading: 'Qu’auraient-ils gagné aux tirages passés?',
      simulatorHeading: `Simulateur de tirages ${of(game)}`,
      simulatorIntro: `Joue vos numéros à des tirages ${of(game)} simulés, aussi vite que votre appareil le permet, jusqu’à ce que vous l’arrêtiez ou qu’ils gagnent le gros lot. Combien de temps faudrait-il jouer pour gagner?`,
      sharedNotice: 'Ces numéros viennent d’un lien partagé.',
      useMyNumbers: 'Utiliser mes numéros',
      start: 'Démarrer',
      reset: 'Réinitialiser',
      share: 'Partager',
      shareNumbers: 'Partager les numéros gagnants',
      drawsPlayed: 'tirages joués',
      yearsPlayed: `ans à jouer chaque ${game.drawDays}`,
      oddsHeading: `Probabilité de gagner chaque lot ${of(game)}`,
      prize: 'Lot',
      timesWon: 'Fois gagné',
      oddsPerDraw: 'Probabilité par tirage',
      statisticsHeading: `Statistiques ${of(game)}`,
      frequencyHeading: `Combien de fois chaque numéro ${of(game)} a été tiré`,
      drawsToCount: 'Tirages à compter',
      mainDraw: 'Tirage principal',
      extraDraws: game.extraDrawsLabel || 'Tirages supplémentaires',
      allDraws: 'Tous',
      yourNumbersLegend: 'Vos numéros',
      prizesHeading: game.region === 'atlantic' ? `Lots ${of(game)} gagnés` : `Lots ${of(game)} gagnés au Canada`,
      winners: 'Gagnants',
      perDraw: 'Par tirage',
      averagePrize: 'Lot moyen',
      totalPaid: 'Total versé',
      atlanticHeading: `Gagnants ${of(game)} au Canada atlantique`,
      atlanticIntro: `Lots ${of(game)} gagnés au Nouveau-Brunswick, en Nouvelle-Écosse, à l’Île-du-Prince-Édouard et à Terre-Neuve-et-Labrador.`,
      faqHeading: `FAQ ${of(game)}`
    }
  },

  checkerNote: (game) => {
    if (!game.selectionDraws.length) return null

    const draws = list(game.selectionDraws.map(kind => kind.drawNamePlural))
    return `Les ${draws} se gagnent avec le numéro de sélection imprimé sur un billet, donc ils ne sont pas vérifiés ici.`
  },

  faq: (game) => {
    const { pickCount, maxNumber, bonus: bonusRule } = game
    const bonusDraw = bonusRule.kind === 'separate'
      ? `${bonus(game, 'un')} de 1 à ${bonusRule.maxNumber}`
      : `un numéro complémentaire parmi les ${maxNumber - pickCount} qui restent`
    const ways = `le nombre de façons différentes de choisir ${pickCount} numéros parmi ${maxNumber}${bonusRule.kind === 'separate' ? `, multiplié par les ${bonusRule.maxNumber} ${game.bonusNamePlural} possibles` : ''}`

    return [
      {
        question: 'D’où viennent les résultats?',
        answer: `De l’API publique des numéros gagnants de ${ALC}, par l’intermédiaire d’un proxy à code source ouvert qui permet de l’utiliser à partir d’une page Web. ${ALC.charAt(0).toUpperCase()}${ALC.slice(1)} ne fournit que les tirages récents, donc les statistiques portent sur ces tirages plutôt que sur toute l’histoire de chaque jeu.`
      },
      ...game.faq,
      {
        question: `Comment fonctionne le simulateur ${of(game)}?`,
        answer: `Pour chaque tirage simulé, il choisit ${pickCount} numéros au hasard de 1 à ${maxNumber}, plus ${bonusDraw}, de la même façon que le vrai tirage. Il fonctionne dans un fil d’exécution en arrière-plan (un Web Worker), ce qui lui permet de simuler des millions de tirages par seconde sans ralentir la page. Il compare ensuite ces tirages à vos numéros et compte les lots que vous auriez gagnés. Les probabilités de son tableau sont calculées exactement, pour que vous puissiez les comparer à ce que la simulation a vraiment donné.`
      },
      {
        question: `Quelle est la probabilité de gagner le gros lot ${of(game)}?`,
        answer: `Avec une sélection de numéros, ${jackpotOdds(game)}${NBSP}: ${ways}. Laissez tourner le simulateur un moment pour vous faire une idée de ce que ça représente.`
      },
      {
        question: 'Les statistiques peuvent-elles m’aider à choisir des numéros gagnants?',
        answer: `Non. Chaque tirage est aléatoire et indépendant, donc un numéro sorti souvent récemment n’a ni plus ni moins de chances de sortir la prochaine fois. Les numéros «${NBSP}chauds${NBSP}» et «${NBSP}froids${NBSP}» décrivent le passé, pas l’avenir.`
      },
      {
        question: `Ce site est-il un site officiel de ${ALC}?`,
        answer: `Non. C’est un projet non officiel, qui n’est ni affilié à ${ALC}, ni approuvé par elle. Vérifiez toujours vos billets auprès de ${ALC} ou d’un détaillant.`
      }
    ]
  },

  errors: {
    unreachable: 'Le serveur des résultats de loterie est injoignable. Veuillez réessayer plus tard.',
    server: (status) => `Le serveur des résultats de loterie a renvoyé une erreur (${status}).`,
    unknown: 'Une erreur s’est produite.'
  },

  statisticsIntro: (game, count, from, to) => `D’après les ${formatCount(count)} tirages ${of(game)} dont ${ALC} publie les résultats, du ${from} au ${to}.`,

  latest: {
    latestDraw: 'Dernier tirage',
    nextDraw: 'Prochain tirage',
    countdown: (timeUntil) => `Dans ${timeUntil}`,
    drawClosed: 'Tirage fermé. Les résultats seront ici dès leur publication.',
    prizeDraws: (prizeDraws) => `En plus${NBSP}: ${list(prizeDraws.map(({ kind, count, prizes }) => `${drawCount(kind, count)} de ${prizes}`))}`,
    prizeRange: (lowest, highest) => `${lowest} à ${highest}`,
    classicJackpot: 'Gros lot du tirage classique',
    goldBallJackpot: 'Gros lot de la Boule d’or',
    goldBallOdds: (balls) => `1 boule d’or parmi ${formatCount(balls)}`,
    topPrize: 'lot principal',
    jackpot: 'gros lot',
    tag: (number) => `Tag ${number}`,
    tagLabel: 'Tag',
    twistNote: (bonusName, topPrize) => `Twist${NBSP}: gagnez jusqu’à ${topPrize} si ces numéros, ${bonusName} compris, correspondent aux sélections Twist de votre billet.`,
    addOnPrizes: (twist) => twist ? 'Lots du Tag et du Twist' : 'Lots du Tag',
    twist: 'Twist',
    match: 'Combinaison',
    prize: 'Lot',
    winners: 'Gagnants',
    tagMatch: (digits) => digits === 6 ? 'Les 6 chiffres' : digits === 1 ? 'Le dernier chiffre' : `Les ${digits} derniers chiffres`,
    twistMatch: (numbers, of) => `${numbers} sur ${of}`,
    addOnNote: (twist) => `Un seul numéro Tag est tiré chaque soir pour tous les jeux, alors ce sont tous les gagnants du Tag de ce soir-là. ${twist ? 'Le Tag et le Twist ne sont vendus' : 'Le Tag n’est vendu'} qu’au Canada atlantique.`,
    copiedMessage: 'Les numéros gagnants et leur lien sont copiés. Collez-les où vous voulez pour les partager.',
    shareText: (game, date, numbers, bonus) => `Numéros gagnants ${of(game)} du ${date}${NBSP}: ${drawNumbers(game, numbers, bonus)}`
  },

  sharing: {
    share: 'Partager',
    copied: 'Copié',
    copyThis: (text) => `Copiez ce texte pour le partager${NBSP}: ${text}`
  },

  picker: {
    remaining: (game, numbers, needsBonus) => {
      const parts = [
        numbers > 0 && `${numbers} ${numbers === 1 ? 'autre numéro' : 'autres numéros'}`,
        needsBonus && bonus(game, 'un')
      ].filter(part => typeof part === 'string')

      return parts.length ? `Choisissez ${list(parts)}` : 'Tout est choisi'
    },
    keyboardHint: 'Utilisez les touches fléchées pour passer d’un numéro à l’autre, et la barre d’espacement ou Entrée pour choisir ou retirer un numéro.'
  },

  ticket: {
    pickNumbers: (game) => `Choisissez ci-dessus ${allNumbers(game)} de votre billet pour le vérifier.`,
    matchedLabel: 'correspondant',
    wonBefore: 'Ce billet a gagné le lot ',
    wonAfter: `${NBSP}: `,
    noPrize: (game, matches, matchedBonus) => {
      const numbers = matches
        ? `${formatCount(matches)} de vos ${formatCount(game.pickCount)} numéros ${matches === 1 ? 'correspond' : 'correspondent'}`
        : 'aucun de vos numéros ne correspond'
      const bonusMatch = game.bonus.kind === 'separate'
        ? (matches ? `, et votre ${game.bonusName} aussi` : `, mais votre ${game.bonusName}, oui`)
        : (matches ? ', et un autre correspond au numéro complémentaire' : ', mais l’un d’eux correspond au numéro complémentaire')
      return `Aucun lot au tirage principal${NBSP}: ${numbers}${matchedBonus ? bonusMatch : ''}.`
    },
    alsoWon: (labels) => `Il a aussi gagné ${list(labels)}${NBSP}: `,
    noExtras: (extraDraws) => `Il ne correspond à aucun des ${list(extraDraws.map(({ kind, count }) => drawCount(kind, count)))}.`
  },

  checker: {
    period: (count, from, to) => `les ${formatCount(count)} derniers tirages (du ${from} au ${to})`,
    pickNumbers: (game, period) => `Choisissez ${allNumbers(game)} pour voir ce qu’ils auraient gagné dans ${period}.`,
    noWins: (period, best) => `Ces numéros n’auraient rien gagné dans ${period}. Le plus grand nombre de numéros correspondants à un même tirage était ${best}.`,
    wonIntro: (period) => `Ces numéros auraient gagné, dans ${period}, `,
    wonTotal: (count, total) => `${formatCount(count)} ${count === 1 ? 'lot' : 'lots'} d’une valeur de ${total}`,
    draw: 'Tirage',
    prize: 'Lot',
    amount: 'Montant',
    prizes: (labels) => labels.join(' et ')
  },

  simulator: {
    timesWon: 'Fois gagné',
    start: 'Démarrer',
    stop: 'Arrêter',
    resume: 'Reprendre',
    copiedMessage: 'Votre résultat et son lien sont copiés. Collez-les où vous voulez pour les partager.',
    paused: 'En pause.',
    pickNumbers: (game) => `Choisissez ${allNumbers(game)} ci-dessus pour commencer.`,
    jackpot: (game, draws) => `Gros lot! Il a fallu ${formatCount(draws)} tirages, soit environ ${formatCount(Math.round(draws / game.drawsPerYear))} ans à jouer chaque ${game.drawDays}. Réinitialisez pour rejouer.`,
    unsupported: 'Le simulateur ne peut pas fonctionner dans ce navigateur. Essayez une version récente de Chrome, Edge, Firefox ou Safari.',
    shareText: (game, results) => {
      const played = `${formatCount(results.draws)} tirages simulés ${of(game)}, soit environ ${formatYears(results.draws / game.drawsPerYear)} ans à jouer chaque ${game.drawDays}`

      if (results.jackpot) return `Mes numéros ont gagné le gros lot ${of(game)} après ${played}. Combien de temps faudrait-il aux vôtres?`

      const best = results.wins.findIndex(wins => wins > 0)
      if (best === -1) return `J’ai joué mes numéros à ${played}, sans gagner un seul lot. Et les vôtres?`

      return `J’ai joué mes numéros à ${played}. Leur meilleur lot${NBSP}: ${game.tiers[best].label}. Et les vôtres?`
    }
  },

  statistics: {
    drawn: (number, count) => `${number}${NBSP}: tiré ${formatCount(count)} fois`,
    mostOften: 'Les plus tirés',
    leastOften: 'Les moins tirés',
    total: 'Total',
    winners: 'Gagnants',
    perDraw: 'Par tirage',
    averagePrize: 'Moyenne'
  },

  atlantic: {
    tableLabel: 'Tableau des gagnants',
    none: 'Aucun gros lot n’a été gagné au Canada atlantique dans ces tirages.',
    draw: 'Tirage',
    prize: 'Lot',
    amount: 'Montant',
    soldIn: 'Lieu de vente',
    jackpot: (label) => `Gros lot (${label})`,
    winners: (count) => ` (${formatCount(count)} gagnants)`,
    showAll: (count) => `Afficher les ${formatCount(count)} lots`,
    showFewer: 'Afficher seulement les plus récents'
  },

  ogImage: {
    eyebrow: 'NON OFFICIEL · CANADA ATLANTIQUE',
    homeSubtitle: 'Résultats, probabilités et statistiques de loterie au Canada atlantique',
    homeFact: 'Et un simulateur de tirages',
    gameSubtitle: 'Numéros gagnants, probabilités, statistiques et simulateur',
    jackpotOdds: (odds) => `Probabilité du gros lot${NBSP}: <strong>${odds}</strong>`,
    drawSubtitle: (date) => `Numéros gagnants du ${date}`,
    nextJackpot: (amount, goldBall) => `${goldBall ? 'Boule d’or' : 'Prochain gros lot'}${NBSP}: <strong>${amount}</strong>`
  }
}
