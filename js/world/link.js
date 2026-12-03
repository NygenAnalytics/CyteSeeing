/* A link can open the game at a project and at a stage of it:

     index.html?project=blood&stage=bureau

   project   blood or brain (the parcels), or a project's own key in js/scenarios.js
   stage     the name of the place (core-facility, cloud, bureau, laundry, weigh-house, marshalling-yard, gallery),
             a short name (core, yard, review), its number (1 to 5), or a stage's own key. Capitals, spaces and
             hyphens do not matter.

   START then goes straight there. Nothing a link does can cost a player their work: every project keeps its own
   progress, a link only changes which one is in hand, and the stages before the one it names are done by Tomo
   where the player has not done them, as on the map (no stars for those). A name the game does not know is passed
   over: an unknown project leaves the choice to the game, an unknown stage opens the project where it stands, and
   a link with nothing in it that the game knows starts the game as if it were not there. */
(function () {
'use strict';
const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
/* short names, beside the ones the registry gives */
const ALSO = { core: 'make', yard: 'order', weigh: 'changes', review: 'gallery' };

/* a project by its key or by the word on its parcel */
function projectNamed(name) {
  return Object.keys(G.SCENARIOS).find(id => name && (norm(id) === name || norm(G.SCENARIOS[id].parcel) === name)) || null;
}
/* every stage a name could mean: its key, its place with or without THE, a short name, or its number (two stages are fifth) */
function stagesNamed(name) {
  if (!name) return [];
  return Object.keys(G.STAGES).filter(id => {
    const st = G.STAGES[id], place = norm(st.name);
    return id !== 'bay' && (norm(id) === name || place === name || place.replace(/^the/, '') === name || ALSO[name] === id || (st.n && String(st.n) === name));
  });
}
/* is a stage on a project's road, and written for its cells */
function has(project, stage) {
  const sc = G.SCENARIOS[project], st = G.STAGES[stage];
  return sc.route.indexOf(stage) >= 0 && (!st.systems || st.systems.indexOf(sc.system) >= 0);
}
/* what an address asks for, for a player with this project in hand (or none): null if it asks for nothing, or
   { project, stage, asked: { project, stage } } with null for whatever is absent or unknown */
function resolve(search, inHand) {
  let q; try { q = new URLSearchParams(search || ''); } catch (e) { return null; }
  const asked = { project: norm(q.get('project')), stage: norm(q.get('stage')) };
  if (!asked.project && !asked.stage) return null;
  const stages = stagesNamed(asked.stage);
  let project = projectNamed(asked.project);
  /* a stage with no project: the project in hand if the stage is on its road, or else the first project that has it */
  if (!project && stages.length) {
    const able = Object.keys(G.SCENARIOS).filter(p => stages.some(s => has(p, s)));
    project = able.indexOf(inHand) >= 0 ? inHand : able[0] || null;
  }
  return { project, stage: (project && stages.find(s => has(project, s))) || null, asked };
}

G.link = {
  resolve,
  /* what the address of this page asks for */
  read: () => resolve(location.search, G.profile.scenario),
  /* one line for the title screen: where START will lead */
  line() {
    const l = G.link.read();
    if (!l || !l.project) return null;
    const st = l.stage && G.STAGES[l.stage];
    return 'THIS LINK OPENS ' + (st ? (st.n ? 'STAGE ' + st.n + ': ' : '') + st.name : 'THE ' + G.SCENARIOS[l.project].parcel + ' PROJECT');
  },
  /* START, with a link in the address: true if the link has taken the player somewhere */
  follow() {
    const l = G.link.read();
    if (!l) return false;
    const was = G.profile.scenario, said = [], args = {};
    let tomo = 0;
    const count = () => { if (G.track) G.track('link_opened', { to_project: l.project, to_stage: l.stage, asked_project: l.asked.project || null, asked_stage: l.asked.stage || null, switched: !!(l.project && was && l.project !== was), tomo_steps: tomo }); };
    if (!l.project) { count(); return false; }
    /* another project comes to hand, and the one that was in hand keeps its own progress */
    if (l.project !== was) { G.setScenario(l.project); if (was) said.push('THE ' + G.SCENARIOS[l.project].parcel + ' PROJECT. YOUR ' + G.SCENARIOS[was].parcel + ' PROJECT IS KEPT.'); }
    if (l.stage) {
      /* what the stages before this one should have made: Tomo does whatever is missing, as on the map */
      const r = G.route(), need = [];
      r.slice(0, r.indexOf(l.stage)).forEach(id => G.STAGES[id].makes.forEach(k => need.push(k)));
      const missing = need.filter(k => !G.state.rooms[k].done);
      if (missing.length) { G.hall.summon(missing); tomo = missing.length; said.push('TOMO DID THE STAGES BEFORE THIS ONE. NO STARS FOR THAT.'); }
      args.floor = l.stage; args.from = 'lift';
    } else if (l.asked.stage) said.push('THE LINK NAMED A STAGE THIS PROJECT DOES NOT HAVE.');
    if (said.length) args.toast = said;
    count();
    G.go('corridor', args);
    return true;
  },
};
})();
