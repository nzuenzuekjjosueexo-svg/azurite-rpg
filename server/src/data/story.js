/**
 * Campagne narrative linéaire — 5 chapitres, stockée intégralement côté serveur.
 * Le client ne reçoit que le nœud courant : il ne peut pas lire la suite,
 * ni sauter un combat, ni s'attribuer une récompense.
 *
 * Types de nœuds :
 *  dialogue    { lines: [{speaker, portrait, text}] }
 *  choice      { prompt, options: [{id, label, hint, result}] }
 *  battle      { encounter, text, onVictory }
 *  boss        { encounter, introLines, victoryLines, onVictory }
 *  reward      { text, gold, xp, items, heal }
 *  unlock      { zoneId, text }
 *  chapter_end { text }
 *
 * `condition` (optionnel) : { flag, equals } — le nœud est ignoré si le drapeau
 * mémorisé dans storyFlags ne correspond pas.
 *
 * `result` d'un choix :
 *  { text, gold, xp, items:[{itemId,quantity}], heal:'full'|number, flags:{}, damage }
 */

export const STORY = [
  /* ================================================================= */
  /* CHAPITRE 1                                                        */
  /* ================================================================= */
  {
    id: 'ch1_verdant',
    title: 'Chapitre I — Ce qui reste de la lumière',
    subtitle: 'Le Creux Verdoyant',
    zoneId: 'verdant_hollow',
    recommendedLevel: 1,
    accent: '#34d399',
    nodes: [
      {
        id: 'ch1_n0',
        type: 'dialogue',
        lines: [
          { speaker: 'Narrateur', portrait: '📖', text: 'Il y a trois cents ans, chaque chose du monde contenait une petite lumière bleue. On l’appelait l’Azur. Personne ne savait ce que c’était. Tout le monde savait à quoi ça servait.' },
          { speaker: 'Narrateur', portrait: '📖', text: 'Puis l’Azur a commencé à s’éteindre. Objet par objet. Village par village. Sans bruit.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Tu es réveillé. Bien. Tu es tombé du haut du Creux et tu as brillé en tombant — bleu, comme au premier jour. Ça ne devrait plus arriver à personne.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Je suis Maève, archiviste sans archive. Si tu portes encore l’Azur, tu es la dernière personne qui puisse le rendre au monde. Ou l’emporter avec toi en mourant. À toi de voir.' },
        ],
      },
      {
        id: 'ch1_n1',
        type: 'choice',
        prompt: 'Un cri monte du sentier en contrebas. Trois villageois sont acculés par la faune du Creux.',
        context: 'Maève ne bouge pas. Elle attend de voir ce que tu fais de ta première décision.',
        options: [
          {
            id: 'help',
            label: 'Descendre les aider',
            hint: 'Combat immédiat, mais les villageois s’en souviendront.',
            result: {
              text: 'Tu dévales la pente. Les villageois ne te remercient pas tout de suite — ils sont trop occupés à courir. Maève, elle, hoche la tête.',
              flags: { helped_villagers: true },
              xp: 30,
            },
          },
          {
            id: 'observe',
            label: 'Observer depuis la crête',
            hint: 'Tu apprends la zone. Tu ne risques rien. Tu ne gagnes personne.',
            result: {
              text: 'Tu regardes. Les villageois s’en sortent, deux d’entre eux blessés. Tu as appris le terrain : les bêtes du Creux chassent en boucle.',
              flags: { helped_villagers: false },
              gold: 60,
              items: [{ itemId: 'minor_potion', quantity: 2 }],
            },
          },
        ],
      },
      {
        id: 'ch1_n2',
        type: 'battle',
        condition: { flag: 'helped_villagers', equals: true },
        text: 'Deux loups gris te barrent le sentier, l’échine basse.',
        encounter: { monsters: [{ id: 'grey_wolf', level: 2 }, { id: 'hollow_rat', level: 1 }] },
        onVictory: { text: 'Les villageois remontent vers toi. L’un d’eux te tend une bourse et une fiole.', gold: 90, items: [{ itemId: 'potion', quantity: 2 }] },
      },
      {
        id: 'ch1_n3',
        type: 'dialogue',
        lines: [
          { speaker: 'Maève', portrait: '🧭', text: 'Le Creux se referme sur lui-même depuis un an. Les ronces poussent vers l’intérieur, comme si quelque chose au centre les tirait.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Ce quelque chose a un nom : le Roi des Ronces. Ce n’était qu’un esprit de bosquet. Il a bu de l’Azur mourant, et ça l’a rendu… propriétaire.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Entraîne-toi d’abord. Le Creux est plein de proies faciles. Reviens quand tu ne trembles plus.' },
        ],
      },
      {
        id: 'ch1_n4',
        type: 'unlock',
        zoneId: 'verdant_hollow',
        text: 'Le Creux Verdoyant est désormais accessible en exploration libre.',
      },
      {
        id: 'ch1_n5',
        type: 'boss',
        text: 'Au cœur du Creux, les ronces forment un trône. Quelque chose y est assis.',
        recommendedLevel: 5,
        encounter: { monsters: [{ id: 'boss_bramble_king', level: 6 }] },
        introLines: [
          { speaker: 'Roi des Ronces', portrait: '👑', text: 'Tu brilles. Depuis combien de temps je n’avais pas vu ça… Reste. Tu feras un très joli pilier.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Ne l’écoute pas. Frappe la sève, pas l’écorce.' },
        ],
        victoryLines: [
          { speaker: 'Roi des Ronces', portrait: '👑', text: 'Ce n’est pas moi… qui ai éteint… le monde. Je n’ai fait que… ramasser…' },
          { speaker: 'Maève', portrait: '🧭', text: 'Il dit vrai. Quelqu’un d’autre éteint l’Azur, et lui n’en récupérait que les miettes. Il faut remonter la chaîne.' },
        ],
        onVictory: { text: 'Le trône de ronces se défait. Sous les racines, une route de basalte que personne n’empruntait plus.', xp: 150, gold: 200, heal: 'full' },
      },
      {
        id: 'ch1_n6',
        type: 'chapter_end',
        text: 'Chapitre I terminé. La Chaussée de Braise s’ouvre devant toi.',
        unlockZone: 'ember_causeway',
        reward: { items: [{ itemId: 'leather_armor', quantity: 1 }] },
      },
    ],
  },

  /* ================================================================= */
  /* CHAPITRE 2                                                        */
  /* ================================================================= */
  {
    id: 'ch2_ember',
    title: 'Chapitre II — La route qui brûle encore',
    subtitle: 'La Chaussée de Braise',
    zoneId: 'ember_causeway',
    recommendedLevel: 7,
    accent: '#fb923c',
    nodes: [
      {
        id: 'ch2_n0',
        type: 'dialogue',
        lines: [
          { speaker: 'Maève', portrait: '🧭', text: 'La Chaussée traverse une plaine qui a pris feu il y a deux siècles et qui n’a jamais fini de brûler. Ce n’est pas naturel : c’est de l’Azur qui se consume au lieu de s’éteindre.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Quelqu’un a compris qu’on pouvait le forcer à brûler. C’est ce quelqu’un qu’on cherche.' },
          { speaker: 'Ferrant', portrait: '⚒️', text: 'Vous êtes les premiers voyageurs depuis l’hiver. Ma forge tient encore parce que je la nourris de cendre. Prenez ce que vous voulez — je ne vendrai plus rien à personne d’ici peu.' },
        ],
      },
      {
        id: 'ch2_n1',
        type: 'choice',
        prompt: 'Ferrant vous propose un marché : il peut reforger votre équipement, ou vous céder ses dernières réserves.',
        context: 'Il n’a de quoi faire qu’une seule chose.',
        options: [
          {
            id: 'forge',
            label: 'Faire reforger l’équipement',
            hint: 'Une arme correcte, tout de suite.',
            result: {
              text: 'Ferrant travaille six heures sans dire un mot. Ce qu’il te rend est plus léger et mieux équilibré que ce que tu portais.',
              items: [{ itemId: 'iron_sword', quantity: 1 }, { itemId: 'focus_band', quantity: 1 }],
              flags: { ferrant_forge: true },
              xp: 80,
            },
          },
          {
            id: 'supplies',
            label: 'Prendre les réserves',
            hint: 'Consommables et pièces. Utile sur la durée.',
            result: {
              text: 'Il vide ses caisses sur l’établi. « Faites-en meilleur usage que moi. »',
              items: [{ itemId: 'hi_potion', quantity: 3 }, { itemId: 'ether', quantity: 3 }, { itemId: 'battle_tonic', quantity: 2 }],
              gold: 250,
              flags: { ferrant_forge: false },
            },
          },
          {
            id: 'refuse',
            label: 'Ne rien prendre',
            hint: 'Il en aura besoin. Peut-être que ça compte.',
            result: {
              text: 'Ferrant te regarde longuement, puis referme ses caisses. « Alors reviens vivant. Je garde tout pour ce jour-là. »',
              flags: { ferrant_debt: true },
              xp: 140,
              heal: 'full',
            },
          },
        ],
      },
      {
        id: 'ch2_n2',
        type: 'battle',
        text: 'Trois silhouettes fumantes se détachent du bas-côté.',
        encounter: { monsters: [{ id: 'cinder_hound', level: 7 }, { id: 'cinder_hound', level: 7 }, { id: 'ash_wraith', level: 8 }] },
        onVictory: { text: 'Les cendres retombent. La route continue.', xp: 120, gold: 130 },
      },
      {
        id: 'ch2_n3',
        type: 'unlock',
        zoneId: 'ember_causeway',
        text: 'La Chaussée de Braise est ouverte à l’exploration libre.',
      },
      {
        id: 'ch2_n4',
        type: 'dialogue',
        lines: [
          { speaker: 'Maève', portrait: '🧭', text: 'Regarde le sol. Les braises dessinent des lignes droites. Ce sont des conduites. On draine l’Azur d’ici vers le nord depuis des décennies.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Et le contremaître de ce chantier est encore là. Il s’appelle lui-même le Tyran des Cendres. Il était humain, avant.' },
        ],
      },
      {
        id: 'ch2_n5',
        type: 'boss',
        text: 'Au bout de la Chaussée, une silhouette couronnée alimente le feu à mains nues.',
        recommendedLevel: 11,
        encounter: { monsters: [{ id: 'boss_ash_tyrant', level: 12 }] },
        introLines: [
          { speaker: 'Tyran des Cendres', portrait: '🔱', text: 'On m’a demandé de faire brûler. Je fais brûler. Tu crois que quelqu’un m’a laissé le choix ?' },
          { speaker: 'Maève', portrait: '🧭', text: 'Demande-lui qui. Après.' },
        ],
        victoryLines: [
          { speaker: 'Tyran des Cendres', portrait: '🔱', text: 'L’Archive… tout est écrit dans l’Archive… ils ont noté chaque lumière qu’ils ont éteinte…' },
          { speaker: 'Maève', portrait: '🧭', text: 'L’Archive Engloutie. Bien sûr. J’y ai travaillé. Avant qu’on la noie.' },
        ],
        onVictory: { text: 'Les conduites se rompent. Pour la première fois depuis deux siècles, la plaine s’éteint — et respire.', xp: 400, gold: 500, heal: 'full' },
      },
      {
        id: 'ch2_n6',
        type: 'reward',
        condition: { flag: 'ferrant_debt', equals: true },
        text: 'Ferrant t’attendait à la sortie de la plaine, ses caisses chargées sur une mule. « Je t’avais dit que je gardais tout. »',
        items: [{ itemId: 'chain_mail', quantity: 1 }, { itemId: 'hi_potion', quantity: 4 }, { itemId: 'swift_boots', quantity: 1 }],
        gold: 400,
      },
      {
        id: 'ch2_n7',
        type: 'chapter_end',
        text: 'Chapitre II terminé. Direction l’Archive Engloutie.',
        unlockZone: 'sunken_archive',
        reward: { items: [{ itemId: 'hi_ether', quantity: 2 }] },
      },
    ],
  },

  /* ================================================================= */
  /* CHAPITRE 3                                                        */
  /* ================================================================= */
  {
    id: 'ch3_archive',
    title: 'Chapitre III — Tout est écrit',
    subtitle: 'L’Archive Engloutie',
    zoneId: 'sunken_archive',
    recommendedLevel: 13,
    accent: '#38bdf8',
    nodes: [
      {
        id: 'ch3_n0',
        type: 'dialogue',
        lines: [
          { speaker: 'Maève', portrait: '🧭', text: 'J’ai passé onze ans ici. Je cataloguais les extinctions : date, lieu, intensité. On m’a dit que c’était de la science. C’était de la comptabilité.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Le jour où j’ai demandé qui lisait mes rapports, l’Archive a été inondée dans la nuit. Officiellement, une crue.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Officieusement : je suis la seule survivante parce que j’étais dehors, en train de poser la question à la mauvaise personne.' },
        ],
      },
      {
        id: 'ch3_n1',
        type: 'battle',
        text: 'Des scribes noyés se redressent dans l’eau noire, plume à la main.',
        encounter: { monsters: [{ id: 'drowned_scribe', level: 13 }, { id: 'memory_leech', level: 13 }] },
        onVictory: { text: 'Les plumes continuent d’écrire quelques secondes après la chute. Puis plus rien.', xp: 260, gold: 220 },
      },
      {
        id: 'ch3_n2',
        type: 'choice',
        prompt: 'Au fond de la salle des registres, deux portes. Derrière l’une, le registre des extinctions. Derrière l’autre, le registre du personnel.',
        context: 'L’eau monte. Tu n’as le temps que pour une seule.',
        options: [
          {
            id: 'extinctions',
            label: 'Le registre des extinctions',
            hint: 'Comprendre le mécanisme. Avantage tactique.',
            result: {
              text: 'Chaque extinction est datée, mesurée, contresignée. Le motif est régulier : l’Azur ne meurt pas, il est déplacé. Vers le nord. Toujours vers le nord.',
              flags: { read_extinctions: true },
              xp: 400,
              items: [{ itemId: 'mage_robe', quantity: 1 }],
            },
          },
          {
            id: 'personnel',
            label: 'Le registre du personnel',
            hint: 'Comprendre qui. Avantage narratif.',
            result: {
              text: 'Une seule signature revient sur trois cents ans, sans jamais changer d’écriture. Et à la dernière page, une ligne qui te concerne : ton nom, inscrit avant ta naissance, dans la colonne « relais ».',
              flags: { read_personnel: true },
              xp: 400,
              items: [{ itemId: 'azure_sigil', quantity: 1 }],
            },
          },
        ],
      },
      {
        id: 'ch3_n3',
        type: 'unlock',
        zoneId: 'sunken_archive',
        text: 'L’Archive Engloutie est ouverte à l’exploration libre.',
      },
      {
        id: 'ch3_n4',
        type: 'battle',
        text: 'Un golem d’archives bloque l’escalier de la salle de lecture.',
        encounter: { monsters: [{ id: 'archive_golem', level: 15 }, { id: 'drowned_scribe', level: 14 }] },
        onVictory: { text: 'Le golem s’effondre en une avalanche de reliures. L’escalier est libre.', xp: 340, gold: 300 },
      },
      {
        id: 'ch3_n5',
        type: 'boss',
        text: 'Dans la salle de lecture, quelqu’un tourne une page. Il n’a pas levé les yeux depuis trois cents ans.',
        recommendedLevel: 16,
        encounter: { monsters: [{ id: 'boss_archivist', level: 17 }] },
        introLines: [
          { speaker: 'L’Archiviste', portrait: '📖', text: 'Maève. Poste 44. Tu as onze ans de retard sur ton rapport.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Je l’ai fini. Il tient en une phrase : vous voliez le monde.' },
          { speaker: 'L’Archiviste', portrait: '📖', text: 'Nous le rangions. Ce n’est pas la même chose. Un monde qui brille n’importe où est un monde qu’on ne peut pas gouverner.' },
        ],
        victoryLines: [
          { speaker: 'L’Archiviste', portrait: '📖', text: 'Je ne suis qu’un index… le Régent tient le volume… la Flèche… tout ce que vous avez perdu est empilé dans la Flèche…' },
        ],
        onVictory: { text: 'L’eau se retire d’un coup, comme rappelée. Au nord, une tour de verre noir perce enfin le brouillard.', xp: 800, gold: 900, heal: 'full' },
      },
      {
        id: 'ch3_n6',
        type: 'chapter_end',
        text: 'Chapitre III terminé. La Flèche d’Obsidienne t’attend.',
        unlockZone: 'obsidian_spire',
        reward: { items: [{ itemId: 'hi_potion', quantity: 3 }, { itemId: 'hi_ether', quantity: 2 }] },
      },
    ],
  },

  /* ================================================================= */
  /* CHAPITRE 4                                                        */
  /* ================================================================= */
  {
    id: 'ch4_spire',
    title: 'Chapitre IV — La tour qui a poussé',
    subtitle: 'La Flèche d’Obsidienne',
    zoneId: 'obsidian_spire',
    recommendedLevel: 19,
    accent: '#a78bfa',
    nodes: [
      {
        id: 'ch4_n0',
        type: 'dialogue',
        lines: [
          { speaker: 'Maève', portrait: '🧭', text: 'Cette tour n’a pas été bâtie. Elle a poussé, étage par étage, à mesure qu’on y entassait de l’Azur volé. C’est un tas. Un très haut tas.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Et au sommet, le Régent Creux. Il ne gouverne rien. Il conserve. C’est pire.' },
        ],
      },
      {
        id: 'ch4_n1',
        type: 'battle',
        text: 'La garde d’obsidienne t’attend dans le hall, en formation.',
        encounter: { monsters: [{ id: 'obsidian_knight', level: 19 }, { id: 'obsidian_knight', level: 19 }] },
        onVictory: { text: 'Les armures se fendent sans un cri. Il n’y avait personne dedans.', xp: 620, gold: 480 },
      },
      {
        id: 'ch4_n2',
        type: 'choice',
        prompt: 'Un séraphin garde l’escalier du sommet. Il ne t’attaque pas. Il te propose de te rendre l’Azur qui te revient, immédiatement, si tu renonces à monter.',
        context: 'Maève ne dit rien. Cette fois, elle ne veut pas influencer.',
        options: [
          {
            id: 'accept',
            label: 'Accepter le pacte',
            hint: 'Puissance immédiate. Et une dette.',
            result: {
              text: 'La lumière entre en toi d’un coup. C’est chaud, c’est bon, et une part de toi comprend en même temps que ça se paiera.',
              flags: { seraph_pact: true },
              xp: 900,
              items: [{ itemId: 'solar_grimoire', quantity: 1 }, { itemId: 'elixir', quantity: 1 }],
              heal: 'full',
            },
          },
          {
            id: 'refuse',
            label: 'Refuser et monter',
            hint: 'Combat immédiat contre le séraphin.',
            result: {
              text: 'Tu passes devant lui sans t’arrêter. Il déploie ses ailes.',
              flags: { seraph_pact: false },
            },
          },
        ],
      },
      {
        id: 'ch4_n3',
        type: 'battle',
        condition: { flag: 'seraph_pact', equals: false },
        text: 'Le séraphin de la Flèche te barre l’escalier.',
        encounter: { monsters: [{ id: 'spire_seraph', level: 21 }] },
        onVictory: { text: 'Il tombe en silence, en s’excusant presque. « Je devais essayer. »', xp: 800, gold: 600, items: [{ itemId: 'aegis_plate', quantity: 1 }] },
      },
      {
        id: 'ch4_n4',
        type: 'unlock',
        zoneId: 'obsidian_spire',
        text: 'La Flèche d’Obsidienne est ouverte à l’exploration libre.',
      },
      {
        id: 'ch4_n5',
        type: 'boss',
        text: 'Au sommet, une salle vide. Un trône. Et dedans, un creux exactement à la forme d’un homme.',
        recommendedLevel: 22,
        encounter: { monsters: [{ id: 'boss_hollow_regent', level: 23 }] },
        introLines: [
          { speaker: 'Régent Creux', portrait: '☠️', text: 'Enfin. Le relais arrive toujours en retard, c’est sa nature.' },
          { speaker: 'Régent Creux', portrait: '☠️', text: 'Je n’ai rien volé. J’ai mis à l’abri. Le monde perdait sa lumière parce qu’il la laissait traîner partout. Moi je l’ai rangée. Ici. En sécurité.' },
          { speaker: 'Maève', portrait: '🧭', text: 'En sécurité et éteinte. Bravo.' },
        ],
        victoryLines: [
          { speaker: 'Régent Creux', portrait: '☠️', text: 'Tu vas la rendre au monde… et le monde va la reperdre… et dans trois cents ans quelqu’un comme moi la rangera de nouveau…' },
          { speaker: 'Régent Creux', portrait: '☠️', text: 'Monte, alors. La Chambre est ouverte. Va voir ce qui t’attend là-haut. Va voir qui t’attend.' },
        ],
        onVictory: { text: 'Le creux dans le trône se referme sur rien. Au-dessus de toi, un plafond de verre bleu se fissure.', xp: 1500, gold: 1400, heal: 'full' },
      },
      {
        id: 'ch4_n6',
        type: 'chapter_end',
        text: 'Chapitre IV terminé. Il ne reste que la Chambre d’Azur.',
        unlockZone: 'azure_vault',
        reward: { items: [{ itemId: 'elixir', quantity: 2 }] },
      },
    ],
  },

  /* ================================================================= */
  /* CHAPITRE 5                                                        */
  /* ================================================================= */
  {
    id: 'ch5_vault',
    title: 'Chapitre V — L’écho',
    subtitle: 'La Chambre d’Azur',
    zoneId: 'azure_vault',
    recommendedLevel: 26,
    accent: '#60a5fa',
    nodes: [
      {
        id: 'ch5_n0',
        type: 'dialogue',
        lines: [
          { speaker: 'Maève', portrait: '🧭', text: 'Trois cents ans d’Azur, empilés dans une seule pièce. Il y a de quoi rallumer le monde entier. Ou de quoi devenir quelque chose que le monde ne pourra plus arrêter.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Je dois te dire une chose maintenant, parce qu’après ce sera trop tard. Tu n’es pas le premier relais. Tu es le neuvième.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Les huit précédents sont montés ici. Aucun n’est redescendu en rendant l’Azur. Ce qui te attend au centre de la Chambre, c’est ce qu’ils sont devenus.' },
        ],
      },
      {
        id: 'ch5_n1',
        type: 'choice',
        prompt: 'Maève te tend son carnet — onze ans de relevés, la seule chose qu’elle ait sauvée de l’Archive.',
        context: '« Prends-le. Si tu deviens comme eux, au moins quelqu’un aura écrit pourquoi. »',
        options: [
          {
            id: 'take',
            label: 'Prendre le carnet',
            hint: 'Elle reste en bas. Tu montes seul, mais préparé.',
            result: {
              text: 'Tu ranges le carnet contre ta poitrine. Elle sourit pour la première fois depuis le Creux.',
              flags: { took_journal: true },
              xp: 1200,
              items: [{ itemId: 'elixir', quantity: 2 }, { itemId: 'hi_ether', quantity: 3 }],
              heal: 'full',
            },
          },
          {
            id: 'leave',
            label: 'Lui rendre le carnet',
            hint: '« Garde-le. Tu écriras la fin toi-même. »',
            result: {
              text: 'Elle serre le carnet contre elle et ne dit rien. Elle te suivra jusqu’à la dernière marche.',
              flags: { took_journal: false },
              xp: 1200,
              items: [{ itemId: 'azure_sigil', quantity: 1 }],
              heal: 'full',
            },
          },
        ],
      },
      {
        id: 'ch5_n2',
        type: 'battle',
        text: 'Les gardiens de la Chambre se lèvent une dernière fois.',
        encounter: { monsters: [{ id: 'spire_seraph', level: 26 }, { id: 'obsidian_knight', level: 26 }] },
        onVictory: { text: 'Ils s’écartent plus qu’ils ne tombent. La route du centre est ouverte.', xp: 1400, gold: 1100 },
      },
      {
        id: 'ch5_n3',
        type: 'unlock',
        zoneId: 'azure_vault',
        text: 'La Chambre d’Azur est ouverte à l’exploration libre.',
      },
      {
        id: 'ch5_n4',
        type: 'boss',
        text: 'Au centre de la Chambre, quelqu’un se tient debout, exactement de ta taille, exactement de ton âge.',
        recommendedLevel: 28,
        encounter: { monsters: [{ id: 'boss_azure_echo', level: 28 }] },
        introLines: [
          { speaker: 'Écho d’Azur', portrait: '💠', text: 'Huitième relais. Je suis monté ici il y a soixante ans avec exactement ton visage et exactement ta certitude.' },
          { speaker: 'Écho d’Azur', portrait: '💠', text: 'On ne rend pas l’Azur au monde. On le porte. Et porter, à la fin, ça veut dire garder. Tu le comprendras en me tuant.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Ou en le rendant quand même. Vas-y.' },
        ],
        victoryLines: [
          { speaker: 'Écho d’Azur', portrait: '💠', text: 'Alors fais-le. Maintenant. Avant d’avoir le temps de trouver une bonne raison de ne pas le faire.' },
        ],
        onVictory: { text: 'Tu ouvres les mains. Trois cents ans de lumière bleue quittent la Chambre par le plafond fendu et se répandent sur le monde, village par village, objet par objet.', xp: 4000, gold: 3000, heal: 'full' },
      },
      {
        id: 'ch5_n5',
        type: 'dialogue',
        lines: [
          { speaker: 'Narrateur', portrait: '📖', text: 'La Flèche s’effondre en poussière de verre. En bas, dans le Creux Verdoyant, un villageois lève les yeux : sa lanterne éteinte depuis un an vient de se rallumer toute seule.' },
          { speaker: 'Maève', portrait: '🧭', text: 'Neuvième relais. Redescendu. C’est la première ligne que j’écris avec plaisir depuis onze ans.' },
          { speaker: 'Narrateur', portrait: '📖', text: 'Le monde reperdra sa lumière. Peut-être dans trois cents ans. Ce sera le problème du dixième.' },
        ],
      },
      {
        id: 'ch5_n6',
        type: 'chapter_end',
        text: 'Campagne terminée. Le monde brille de nouveau — et l’exploration libre reste ouverte.',
        final: true,
        reward: { items: [{ itemId: 'azure_sigil', quantity: 1 }] },
      },
    ],
  },
];

export function getChapter(index) {
  return STORY[index] ?? null;
}

export function getNode(chapterIndex, nodeIndex) {
  const chapter = getChapter(chapterIndex);
  if (!chapter) return null;
  return chapter.nodes[nodeIndex] ?? null;
}

export const CHAPTER_SUMMARIES = STORY.map((c, index) => ({
  index,
  id: c.id,
  title: c.title,
  subtitle: c.subtitle,
  zoneId: c.zoneId,
  recommendedLevel: c.recommendedLevel,
  accent: c.accent,
  nodeCount: c.nodes.length,
}));
