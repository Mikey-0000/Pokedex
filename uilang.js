'use strict';
/* Interface language: translates navigation, search boxes and the main action buttons to match the chosen Pokédex language. */
(function () {
    const { $ } = window.Dex;
    /* key = element id or selector; en = original text; then one entry per language */
    const T = [
        ['nav a[data-group="home"] small', 'HOME', { es: 'INICIO', fr: 'ACCUEIL', de: 'START', it: 'HOME', ja: 'ホーム', ko: '홈', 'zh-Hans': '首页', 'zh-Hant': '首頁' }],
        ['nav a[data-group="dex"] small', 'POKÉDEX', { es: 'POKÉDEX', fr: 'POKÉDEX', de: 'POKÉDEX', it: 'POKÉDEX', ja: '図鑑', ko: '도감', 'zh-Hans': '图鉴', 'zh-Hant': '圖鑑' }],
        ['nav a[data-group="collection"] small', 'COLLECTION', { es: 'COLECCIÓN', fr: 'COLLECTION', de: 'SAMMLUNG', it: 'COLLEZIONE', ja: 'コレクション', ko: '컬렉션', 'zh-Hans': '收藏', 'zh-Hant': '收藏' }],
        ['nav a[data-group="play"] small', 'PLAY', { es: 'JUGAR', fr: 'JOUER', de: 'SPIELEN', it: 'GIOCA', ja: 'あそぶ', ko: '플레이', 'zh-Hans': '游玩', 'zh-Hant': '遊玩' }],
        ['nav a[data-group="tools"] small', 'TOOLS', { es: 'HERRAMIENTAS', fr: 'OUTILS', de: 'WERKZEUGE', it: 'STRUMENTI', ja: 'どうぐ', ko: '도구', 'zh-Hans': '工具', 'zh-Hant': '工具' }],
        ['nav a[data-group="trainer"] small', 'TRAINER', { es: 'ENTRENADOR', fr: 'DRESSEUR', de: 'TRAINER', it: 'ALLENATORE', ja: 'トレーナー', ko: '트레이너', 'zh-Hans': '训练家', 'zh-Hant': '訓練家' }],
        ['nav a[data-group="about"] small', 'ABOUT', { es: 'INFO', fr: 'À PROPOS', de: 'INFO', it: 'INFO', ja: '情報', ko: '정보', 'zh-Hans': '关于', 'zh-Hant': '關於' }],
        ['#search@placeholder', 'Search name or number…', { es: 'Buscar nombre o número…', fr: 'Chercher un nom ou un numéro…', de: 'Name oder Nummer suchen…', it: 'Cerca nome o numero…', ja: '名前か番号で検索…', ko: '이름 또는 번호 검색…', 'zh-Hans': '搜索名称或编号…', 'zh-Hant': '搜尋名稱或編號…' }],
        ['#mv-search@placeholder', 'Search moves…', { es: 'Buscar movimientos…', fr: 'Chercher une capacité…', de: 'Attacken suchen…', it: 'Cerca mosse…', ja: 'わざを検索…', ko: '기술 검색…', 'zh-Hans': '搜索招式…', 'zh-Hant': '搜尋招式…' }],
        ['#ab-search@placeholder', 'Search abilities…', { es: 'Buscar habilidades…', fr: 'Chercher un talent…', de: 'Fähigkeiten suchen…', it: 'Cerca abilità…', ja: 'とくせいを検索…', ko: '특성 검색…', 'zh-Hans': '搜索特性…', 'zh-Hant': '搜尋特性…' }],
        ['#c-throw', 'THROW BALL!', { es: '¡LANZAR BALL!', fr: 'LANCER LA BALL !', de: 'BALL WERFEN!', it: 'LANCIA LA BALL!', ja: 'ボールを投げる！', ko: '볼 던지기!', 'zh-Hans': '投球！', 'zh-Hant': '投球！' }],
        ['#c-skip', 'FIND ANOTHER', { es: 'BUSCAR OTRO', fr: 'EN TROUVER UN AUTRE', de: 'NÄCHSTES SUCHEN', it: 'CERCANE UN ALTRO', ja: '別のポケモンを探す', ko: '다른 포켓몬 찾기', 'zh-Hans': '寻找另一只', 'zh-Hant': '尋找另一隻' }],
        ['#ct-go', 'ENTER THE CONTEST', { es: 'ENTRAR AL CONCURSO', fr: 'ENTRER AU CONCOURS', de: 'AM WETTBEWERB TEILNEHMEN', it: 'ENTRA NEL CONCORSO', ja: 'コンテストに出る', ko: '콘테스트 참가', 'zh-Hans': '参加华丽大赛', 'zh-Hant': '參加華麗大賽' }],
        ['#db-go', 'START DOUBLE BATTLE', { es: 'INICIAR COMBATE DOBLE', fr: 'LANCER LE COMBAT DOUBLE', de: 'DOPPELKAMPF STARTEN', it: 'AVVIA LOTTA DOPPIA', ja: 'ダブルバトル開始', ko: '더블 배틀 시작', 'zh-Hans': '开始双打对战', 'zh-Hant': '開始雙打對戰' }],
        ['#tc-go', 'COMPARE', { es: 'COMPARAR', fr: 'COMPARER', de: 'VERGLEICHEN', it: 'CONFRONTA', ja: '比較', ko: '비교', 'zh-Hans': '比较', 'zh-Hant': '比較' }]
    ];
    const HEADS = {"FAVOURITES": {"es": "FAVORITOS", "fr": "FAVORIS", "de": "FAVORITEN", "it": "PREFERITI", "ko": "즐겨찾기", "zh-Hans": "收藏", "zh-Hant": "收藏"}, "PARTY BUILDER": {"es": "EQUIPO", "fr": "ÉQUIPE", "de": "TEAM-BAUER", "it": "SQUADRA", "ko": "파티 짜기", "zh-Hans": "队伍编成", "zh-Hant": "隊伍編成"}, "LIVING DEX": {"es": "POKÉDEX VIVA", "fr": "POKÉDEX VIVANT", "de": "LEBENDE DEX", "it": "POKÉDEX VIVENTE", "ko": "리빙 도감", "zh-Hans": "活图鉴", "zh-Hant": "活圖鑑"}, "BATTLE": {"es": "COMBATE", "fr": "COMBAT", "de": "KAMPF", "it": "LOTTA", "ko": "배틀", "zh-Hans": "对战", "zh-Hant": "對戰"}, "CATCH": {"es": "CAPTURA", "fr": "CAPTURE", "de": "FANGEN", "it": "CATTURA", "ko": "포획", "zh-Hans": "捕获", "zh-Hant": "捕獲"}, "WHO'S THAT?": {"es": "¿QUIÉN ES ESE POKÉMON?", "fr": "QUEL EST CE POKÉMON ?", "de": "WER IST DAS?", "it": "CHI È QUESTO POKÉMON?", "ko": "이 포켓몬은 누구?", "zh-Hans": "这是谁？", "zh-Hant": "這是誰？"}, "HIGHER OR LOWER": {"es": "MÁS O MENOS", "fr": "PLUS OU MOINS", "de": "HÖHER ODER TIEFER", "it": "PIÙ O MENO", "ko": "하이 앤 로우", "zh-Hans": "高还是低", "zh-Hant": "高還是低"}, "CONTEST": {"es": "CONCURSO", "fr": "CONCOURS", "de": "WETTBEWERB", "it": "CONCORSO", "ko": "콘테스트", "zh-Hans": "华丽大赛", "zh-Hant": "華麗大賽"}, "DOUBLE BATTLE": {"es": "COMBATE DOBLE", "fr": "COMBAT DOUBLE", "de": "DOPPELKAMPF", "it": "LOTTA DOPPIA", "ko": "더블 배틀", "zh-Hans": "双打对战", "zh-Hant": "雙打對戰"}, "STORY MODE": {"es": "MODO HISTORIA", "fr": "MODE HISTOIRE", "de": "STORY-MODUS", "it": "MODALITÀ STORIA", "ko": "스토리 모드", "zh-Hans": "故事模式", "zh-Hant": "故事模式"}, "SHINY HUNT": {"es": "CAZA DE SHINY", "fr": "CHASSE AUX CHROMATIQUES", "de": "SHINY-JAGD", "it": "CACCIA SHINY", "ko": "이로치 사냥", "zh-Hans": "闪光狩猎", "zh-Hant": "閃光狩獵"}, "CRY SOUNDBOARD": {"es": "GRITOS", "fr": "CRIS", "de": "SCHREIE", "it": "VERSI", "ko": "울음소리", "zh-Hans": "叫声", "zh-Hant": "叫聲"}, "TYPE CHART": {"es": "TABLA DE TIPOS", "fr": "TABLE DES TYPES", "de": "TYPEN-TABELLE", "it": "TABELLA TIPI", "ko": "타입 상성표", "zh-Hans": "属性相克表", "zh-Hant": "屬性相剋表"}, "MOVES": {"es": "MOVIMIENTOS", "fr": "CAPACITÉS", "de": "ATTACKEN", "it": "MOSSE", "ko": "기술", "zh-Hans": "招式", "zh-Hant": "招式"}, "ABILITIES": {"es": "HABILIDADES", "fr": "TALENTS", "de": "FÄHIGKEITEN", "it": "ABILITÀ", "ko": "특성", "zh-Hans": "特性", "zh-Hant": "特性"}, "MOVE TUTOR": {"es": "TUTOR DE MOVS.", "fr": "TUTEUR", "de": "ATTACKEN-LEHRER", "it": "INSEGNAMOSSE", "ko": "기술 가르쳐주기", "zh-Hans": "招式教学", "zh-Hant": "招式教學"}, "EVOLUTION LAB": {"es": "LABORATORIO EVOLUTIVO", "fr": "LABO D'ÉVOLUTION", "de": "EVOLUTIONSLABOR", "it": "LABORATORIO EVOLUZIONI", "ko": "진화 연구소", "zh-Hans": "进化实验室", "zh-Hant": "進化實驗室"}, "ITEMS & BERRIES": {"es": "OBJETOS Y BAYAS", "fr": "OBJETS ET BAIES", "de": "ITEMS & BEEREN", "it": "OGGETTI E BACCHE", "ko": "도구 & 나무열매", "zh-Hans": "道具和树果", "zh-Hant": "道具與樹果"}, "STAT CALCULATOR": {"es": "CALCULADORA", "fr": "CALCULATEUR", "de": "WERTE-RECHNER", "it": "CALCOLATORE", "ko": "능력치 계산기", "zh-Hans": "能力计算器", "zh-Hant": "能力計算器"}, "KANTO MAP": {"es": "MAPA DE KANTO", "fr": "CARTE DE KANTO", "de": "KANTO-KARTE", "it": "MAPPA DI KANTO", "ko": "관동 지도", "zh-Hans": "关东地图", "zh-Hant": "關東地圖"}, "TRAINER CARD": {"es": "TARJETA DE ENTRENADOR", "fr": "CARTE DE DRESSEUR", "de": "TRAINERKARTE", "it": "CARD ALLENATORE", "ko": "트레이너 카드", "zh-Hans": "训练家卡", "zh-Hant": "訓練家卡"}, "GYM BADGES": {"es": "MEDALLAS", "fr": "BADGES", "de": "ORDEN", "it": "MEDAGLIE", "ko": "체육관 배지", "zh-Hans": "徽章", "zh-Hant": "徽章"}, "ABOUT": {"es": "ACERCA DE", "fr": "À PROPOS", "de": "ÜBER", "it": "INFO", "ko": "정보", "zh-Hans": "关于", "zh-Hant": "關於"}};
    const orig = new Map();
    function apply(lang) {
        T.forEach(([sel, en, tr]) => {
            const [css, attr] = sel.split('@'), el = document.querySelector(css); if (!el) return;
            const word = lang === 'en' ? en : tr[lang] || en;
            if (attr) { if (!orig.has(el)) orig.set(el, el.getAttribute(attr)); el.setAttribute(attr, lang === 'en' ? orig.get(el) : word); }
            else { if (!orig.has(el)) orig.set(el, el.textContent); el.textContent = lang === 'en' ? orig.get(el) : word; }
        });
        document.querySelectorAll('main h2').forEach(h => {
            if (!orig.has(h)) orig.set(h, h.textContent);
            const o = orig.get(h), i = o.indexOf(' / '); if (i < 0) return;
            const jp = o.slice(0, i), en = o.slice(i + 3).replace(/&amp;/g, '&');
            const word = HEADS[en.trim()];
            h.textContent = lang === 'en' ? o : lang === 'ja' ? jp : word && word[lang] ? `${jp} / ${word[lang]}` : o;
        });
        const sb = $('settings-btn'); if (sb) { const w = { en: 'SETTINGS', es: 'AJUSTES', fr: 'RÉGLAGES', de: 'EINSTELLUNGEN', it: 'IMPOSTAZIONI', ja: '設定', ko: '설정', 'zh-Hans': '设置', 'zh-Hant': '設定' }[lang]; if (w) sb.textContent = `⚙ ${w}`; }
    }
    document.addEventListener('dex:lang', e => apply(e.detail.lang));
    apply(window.Dex.lang ? window.Dex.lang() : 'en');
})();
