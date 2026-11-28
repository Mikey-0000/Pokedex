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
    const orig = new Map();
    function apply(lang) {
        T.forEach(([sel, en, tr]) => {
            const [css, attr] = sel.split('@'), el = document.querySelector(css); if (!el) return;
            const word = lang === 'en' ? en : tr[lang] || en;
            if (attr) { if (!orig.has(el)) orig.set(el, el.getAttribute(attr)); el.setAttribute(attr, lang === 'en' ? orig.get(el) : word); }
            else { if (!orig.has(el)) orig.set(el, el.textContent); el.textContent = lang === 'en' ? orig.get(el) : word; }
        });
        const sb = $('settings-btn'); if (sb) { const w = { en: 'SETTINGS', es: 'AJUSTES', fr: 'RÉGLAGES', de: 'EINSTELLUNGEN', it: 'IMPOSTAZIONI', ja: '設定', ko: '설정', 'zh-Hans': '设置', 'zh-Hant': '設定' }[lang]; if (w) sb.textContent = `⚙ ${w}`; }
    }
    document.addEventListener('dex:lang', e => apply(e.detail.lang));
    apply(window.Dex.lang ? window.Dex.lang() : 'en');
})();
