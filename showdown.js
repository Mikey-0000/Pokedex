'use strict';
/* Team export / import in the standard Pokémon Showdown text format (species, nature, moves). */
(function () {
    const { $, store, toast } = window.Dex;
    const host = $('team'); if (!host) return;
    const box = document.createElement('div'); box.className = 'tc'; box.id = 'showdown';
    box.innerHTML = '<h3 class="lb-h">TEAM TEXT (SHOWDOWN FORMAT)</h3><p class="st-note">Export your party as text to share or paste into other battle tools, or paste a team here to import it. Species, nature and moves are used.</p><textarea id="sd-text" rows="8" spellcheck="false" aria-label="Team in Showdown text format" placeholder="Pikachu\nAdamant Nature\n- Thunderbolt"></textarea><div class="ct-setup"><button type="button" class="btn-sm" id="sd-export">EXPORT MY PARTY</button><button type="button" class="btn-sm" id="sd-copy">COPY</button><button type="button" class="btn-sm" id="sd-import">IMPORT TEAM</button></div><p id="sd-msg" class="st-note" role="status"></p>';
    host.appendChild(box);
    const msg = t => { $('sd-msg').textContent = t; };
    const slug = n => n.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const title = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    async function exportTeam() {
        const L = window.Dex.battleLib, ids = window.Dex.party?.ids || [];
        if (!ids.length) return msg('Your party is empty — add Pokémon in the Party section first.');
        msg('Building…');
        const out = await Promise.all(ids.map(async id => {
            const p = window.Dex.mon(id), t1 = p.types[0], t2 = p.types[1] || t1;
            let ability = '';
            try { const d = await window.Dex.getPokemon(id); ability = (d.abilities || []).find(a => !a.is_hidden)?.ability.name || ''; } catch { /* offline */ }
            const own = L?.setFor(id), moves = own?.length ? own.map(m => m.name) : [L?.TM[t1]?.[0], L?.TM[t2]?.[1], 'Tackle'].filter(Boolean);
            const nat = window.Dex.natureOf?.(id);
            return [`${p.name}`, ability ? `Ability: ${title(ability)}` : '', 'Level: 50', nat ? `${nat} Nature` : '', ...moves.map(m => `- ${m}`)].filter(Boolean).join('\n');
        }));
        $('sd-text').value = out.join('\n\n'); msg(`Exported ${ids.length} Pokémon.`);
    }
    async function importTeam() {
        const L = window.Dex.battleLib, blocks = $('sd-text').value.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).slice(0, 6);
        if (!blocks.length) return msg('Paste a team first.');
        const all = window.Dex.sortedAll(), nats = store.get('archive-natures', {}) || {}, sets = L?.sets() || {}, found = [], notes = [];
        for (const blk of blocks) {
            const lines = blk.split('\n').map(l => l.trim());
            let head = lines[0].replace(/\s*@.*$/, '').replace(/\s*\((M|F)\)\s*$/, '');
            const paren = head.match(/\(([^)]+)\)\s*$/); if (paren) head = paren[1];
            const sp = all.find(p => slug(p.name) === slug(head));
            if (!sp) { notes.push(`"${head}" not found`); continue; }
            found.push(sp.id);
            const nat = lines.map(l => l.match(/^(\w+) Nature$/i)?.[1]).find(Boolean);
            if (nat) { const k = Object.keys(window.Dex.NAT || {}).find(n => n.toLowerCase() === nat.toLowerCase()); if (k) nats[sp.id] = k; }
            const mv = lines.filter(l => l.startsWith('-')).map(l => slug(l.slice(1))).filter(Boolean).slice(0, 4);
            if (mv.length && L) {
                let legal = null;
                try { legal = new Set(((await window.Dex.getPokemon(sp.id)).moves || []).map(m => m.move.name)); } catch { /* offline: cannot check */ }
                const ok = legal ? mv.filter(m => legal.has(m)) : mv;
                if (legal && ok.length < mv.length) notes.push(`${sp.name} cannot learn ${mv.filter(m => !legal.has(m)).map(title).join(', ')}`);
                const raw = await Promise.all(ok.map(m => L.moveInfo(m).catch(() => null)));
                const infos = raw.filter(i => i && i.power && i.cat !== 'status');
                if (raw.some(i => i && (!i.power || i.cat === 'status'))) notes.push(`${sp.name}: status moves are not used in battles`);
                if (infos.length) sets[sp.id] = infos;
            }
        }
        if (!found.length) return msg('No known Pokémon found. ' + notes.join('; '));
        store.set('archive-natures', nats); store.set('archive-moveset', sets);
        [...(window.Dex.party.ids)].forEach(id => window.Dex.party.toggle(id));
        found.forEach(id => window.Dex.party.toggle(id));
        msg(`Imported ${found.length} Pokémon.${notes.length ? ' Skipped: ' + notes.join('; ') : ''} Natures and legal damaging moves were applied.`);
        toast('Team imported!');
    }
    box.addEventListener('click', async e => {
        if (e.target.id === 'sd-export') exportTeam();
        else if (e.target.id === 'sd-import') importTeam().catch(() => msg('Could not read that team.'));
        else if (e.target.id === 'sd-copy') { try { await navigator.clipboard.writeText($('sd-text').value); toast('Copied!'); } catch { $('sd-text').select(); } }
    });
})();
