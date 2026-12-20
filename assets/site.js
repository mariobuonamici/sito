(() => {
  const ridotto = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cartiglio = document.getElementById('cartiglio');

  // Riscrive un campo del cartiglio con la stessa tendina in ogni pagina
  const riscrivi = (el, valore, ritardo = 0) => {
    if (!el || el.textContent === valore) return;
    el.textContent = valore;
    if (!ridotto.matches && el.animate) {
      el.animate(
        [{ opacity: 0, transform: 'translateY(5px)', clipPath: 'inset(0 100% 0 0)' },
         { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }],
        { duration: 360, delay: ritardo, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
      );
    }
  };

  // La sezione piu visibile tra quelle osservate
  const osserva = (elementi, quandoCambia) => {
    const visibili = new Map();
    let attuale = null;
    const io = new IntersectionObserver((voci) => {
      voci.forEach((v) => visibili.set(v.target, v.intersectionRatio));
      let migliore = null; let max = 0;
      visibili.forEach((r, el) => { if (r > max) { max = r; migliore = el; } });
      if (migliore && migliore !== attuale) { attuale = migliore; quandoCambia(migliore); }
    }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
    elementi.forEach((s) => io.observe(s));
  };

  const classi = document.body.classList;
  mappa();
  if (classi.contains('pagina-progetto')) {
    progetto();
  } else if (classi.contains('pagina-home')) {
    if (document.querySelector('.indice-home')) indiceHome(); else vetrina();
  } else if (classi.contains('pagina-news') || classi.contains('pagina-media')) {
    archivio();
  } else {
    home();
  }

  // Contatti: la mappa di Google si carica solo quando il visitatore la chiede (niente cookie prima)
  function mappa() {
    document.querySelectorAll('[data-mappa]').forEach((b) => {
      b.addEventListener('click', () => {
        const box = b.closest('.mappa-riquadro');
        const f = document.createElement('iframe');
        f.src = b.dataset.mappa;
        f.title = 'Mappa: dove si trova lo studio';
        f.referrerPolicy = 'no-referrer-when-downgrade';
        f.allowFullscreen = true;
        box.replaceChildren(f);
        box.classList.add('is-caricata');
        f.focus();
      });
    });
  }

  // Dissolvenza lenta tra le pagine solo dalla home a una scheda (click su un nome).
  // Il foglio di stile la attiva ovunque; qui la si salta in tutti gli altri passaggi.
  let versoScheda = false;
  window.addEventListener('pageswap', (e) => {
    if (e.viewTransition && !versoScheda) e.viewTransition.skipTransition();
    versoScheda = false;
  });

  // Home, indice dei nomi: il nome sotto il mouse (o col fuoco) mostra un piccolo provino tondo della sua foto sul righello, sotto il suo anno.
  // Senza mouse (telefono, tablet) e su schermi stretti restano solo i nomi, senza foto.
  function indiceHome() {
    const sezione = document.querySelector('.indice-home');
    // I due strati per la dissolvenza si creano qui: nella pagina non restano immagini vuote
    const sfondo = sezione.querySelector('.ih-sfondo');
    const strati = [0, 1].map(() => { const im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; sfondo.append(im); return im; });
    const nomi = [...sezione.querySelectorAll('.ih-nomi a')];
    let davanti = 0; let attivo = null; let chiudi = null; let richiesta = 0;

    // Telefono e tablet: la home resta solo testo, nessuna foto di sfondo
    const soloTesto = window.matchMedia('(max-width: 767px), (hover: none)');
    const mostra = (a) => {
      if (soloTesto.matches) return;
      clearTimeout(chiudi);
      if (attivo) attivo.classList.remove('is-attivo');
      attivo = a; a.classList.add('is-attivo');
      sezione.classList.add('is-scelta');
      posa(a);
      if (!a.dataset.img) { richiesta++; sezione.classList.remove('is-foto'); return; }
      const n = ++richiesta;
      const dietro = strati[1 - davanti];
      const pre = new Image();
      pre.onload = () => {
        if (n !== richiesta) return;
        dietro.src = a.dataset.img;
        dietro.classList.add('is-visibile');
        strati[davanti].classList.remove('is-visibile');
        davanti = 1 - davanti;
        sezione.classList.add('is-foto');
      };
      pre.src = a.dataset.img;
    };
    // Il provino tondo sta sul righello, sotto l'anno del progetto (la stessa posizione della sua tacca)
    sezione.querySelector('.ih-scala').append(sfondo);
    const posa = (a) => {
      const t = sezione.querySelector(`.ih-tacca[data-k="${a.dataset.k}"]`);
      if (t) sfondo.style.setProperty('--x', t.style.getPropertyValue('--x'));
    };

    const nascondi = () => {
      clearTimeout(chiudi);
      chiudi = setTimeout(() => {
        richiesta++;
        sezione.classList.remove('is-foto', 'is-scelta');
        if (attivo) attivo.classList.remove('is-attivo');
        attivo = null;
      }, 180);
    };

    // Il righello del tempo: la tacca del nome sotto il mouse (o col fuoco) si accende
    const tacche = new Map([...sezione.querySelectorAll('.ih-tacca')].map((t) => [t.dataset.k, t]));
    let tacca = null;
    const accendi = (a) => {
      if (tacca) tacca.classList.remove('is-accesa');
      tacca = tacche.get(a ? a.dataset.k : '') || null;
      if (tacca) tacca.classList.add('is-accesa');
    };
    nomi.forEach((a) => {
      a.addEventListener('mouseenter', () => accendi(a));
      a.addEventListener('focus', () => accendi(a));
      a.addEventListener('blur', () => accendi(null));
    });
    sezione.querySelector('.ih-nomi').addEventListener('mouseleave', () => accendi(null));
    // e al contrario: la tacca sotto il mouse accende il suo nome e il provino tondo; col click apre la scheda
    const perK = new Map(nomi.map((a) => [a.dataset.k, a]));
    tacche.forEach((t, k) => {
      const a = perK.get(k);
      if (!a) return;
      t.title = a.firstChild.textContent + ', ' + (a.querySelector('sup') ? a.querySelector('sup').textContent : '');
      t.addEventListener('mouseenter', () => { accendi(a); mostra(a); });
      t.addEventListener('click', () => { versoScheda = true; window.location.href = a.href; });
    });
    sezione.querySelector('.ih-scala').addEventListener('mouseleave', () => { accendi(null); nascondi(); });

    nomi.forEach((a) => {
      a.addEventListener('click', () => { versoScheda = true; });
      a.addEventListener('mouseenter', () => mostra(a));
      a.addEventListener('focus', () => mostra(a));
      a.addEventListener('blur', nascondi);
    });
    sezione.querySelector('.ih-nomi').addEventListener('mouseleave', nascondi);

  }

  // Home: una tavola alla volta, dissolvenza lenta, pausa e scelta diretta
  function vetrina() {
    const voci = [...document.querySelectorAll('.vetrina-voce')];
    const testi = [...document.querySelectorAll('.vetrina-testo')];
    const numeri = [...document.querySelectorAll('.vetrina-numeri [data-vai]')];
    const miniature = [...document.querySelectorAll('.indice-griglia--vetrina [data-vai]')];
    const pausa = document.querySelector('.vetrina-pausa');
    const sezione = document.querySelector('.vetrina');
    if (!voci.length) return;
    const campi = {};
    if (cartiglio) cartiglio.querySelectorAll('[data-campo]').forEach((el) => { campi[el.dataset.campo] = el; });
    let i = 0;
    let timer = null;
    let fermo = ridotto.matches;
    let sospeso = false;

    const mostra = (k) => {
      i = (k + voci.length) % voci.length;
      voci.forEach((v, j) => {
        v.classList.toggle('is-attiva', j === i);
        v.setAttribute('aria-hidden', j === i ? 'false' : 'true');
        if (j === i) v.querySelector('img').loading = 'eager';
      });
      testi.forEach((t, j) => { t.hidden = j !== i; t.classList.toggle('is-attiva', j === i); });
      numeri.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
      miniature.forEach((a, j) => a.classList.toggle('is-attiva', j === i));
      const d = voci[i].dataset;
      if (cartiglio) {
        cartiglio.classList.toggle('is-vinto', d.vinto === '1');
        riscrivi(campi.stato, d.stato, 0);
        riscrivi(campi.ente, d.ente, 40);
        riscrivi(campi.luogo, d.luogo, 80);
        riscrivi(campi.anno, d.anno, 120);
        riscrivi(campi.num, d.n, 160);
      }
      aggiornaConto();
      // precarica la successiva
      const succ = voci[(i + 1) % voci.length].querySelector('img');
      if (succ) succ.loading = 'eager';
    };
    const avvia = () => {
      clearInterval(timer);
      if (!fermo && !sospeso) timer = setInterval(() => mostra(i + 1), 3000);
    };
    const conto = document.querySelector('[data-conto]');
    const aggiornaConto = () => { if (conto) conto.textContent = String(i + 1); };
    document.querySelectorAll('.vetrina-freccia').forEach((b) => b.addEventListener('click', () => {
      mostra(i + Number(b.dataset.dir));
      aggiornaConto();
      avvia();
    }));
    numeri.concat(miniature).forEach((el) => el.addEventListener('click', (e) => {
      e.preventDefault();
      mostra(Number(el.dataset.vai) - 1);
      avvia();
    }));
    if (pausa) {
      const etichetta = () => {
        pausa.textContent = fermo ? 'Avvia' : 'Pausa';
        pausa.setAttribute('aria-pressed', fermo ? 'true' : 'false');
      };
      etichetta();
      pausa.addEventListener('click', () => { fermo = !fermo; etichetta(); avvia(); });
    }
    // In home le foto riempiono lo schermo: si sospende solo sopra la didascalia e i comandi
    const zona = sezione.querySelector('[data-zona-pausa]') || sezione;
    zona.addEventListener('mouseenter', () => { sospeso = true; avvia(); });
    zona.addEventListener('mouseleave', () => { sospeso = false; avvia(); });
    sezione.addEventListener('focusin', () => { sospeso = true; avvia(); });
    sezione.addEventListener('focusout', () => { sospeso = false; avvia(); });
    document.addEventListener('visibilitychange', () => { sospeso = document.hidden; avvia(); });
    mostra(0);
    avvia();
  }

  // News e Media: il cartiglio segna l'anno in vista; i video si caricano solo al play
  function archivio() {
    const num = cartiglio && cartiglio.querySelector('[data-campo="num"]');
    const blocchi = [...document.querySelectorAll('[data-n]')];
    // Media e News: la voce dell'elenco laterale del blocco in vista (video o anno) resta evidenziata
    const voci = [...document.querySelectorAll('[data-vai-blocco]')];
    const bloccoDi = (a) => { const t = document.querySelector(a.getAttribute('href')); return t && t.closest('[data-n]'); };
    const segnaVoce = (blocco) => voci.forEach((a) => {
      if (bloccoDi(a) === blocco) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    let sceltoIl = 0;
    if (num && blocchi.length) {
      num.textContent = blocchi[0].dataset.n;
      segnaVoce(blocchi[0]);
      osserva(blocchi, (el) => {
        // Subito dopo un clic sull'elenco vale il blocco scelto, non il vicino della stessa fila
        if (Date.now() - sceltoIl < 1500) return;
        riscrivi(num, el.dataset.n); segnaVoce(el);
      });
    }
    // Clic su una voce: la pagina scorre al blocco, che resta evidenziato in giallo finché non se ne sceglie un altro
    voci.forEach((a) => a.addEventListener('click', (e) => {
      const blocco = bloccoDi(a);
      if (!blocco) return;
      e.preventDefault();
      blocco.scrollIntoView({ behavior: ridotto.matches ? 'auto' : 'smooth', block: blocco.matches('.video') ? 'center' : 'start' });
      history.replaceState(null, '', a.getAttribute('href'));
      scegli(blocco);
    }));
    function scegli(blocco) {
      sceltoIl = Date.now();
      segnaVoce(blocco);
      if (num) riscrivi(num, blocco.dataset.n);
      document.querySelectorAll('.is-scelto').forEach((v) => v.classList.remove('is-scelto'));
      blocco.classList.add('is-scelto');
    }
    document.querySelectorAll('.video-play').forEach((b) => {
      b.addEventListener('click', () => {
        // Anche il video avviato dalla griglia prende la cornice gialla
        const blocco = b.closest('[data-n]');
        if (blocco) scegli(blocco);
        const id = b.dataset.video;
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
        f.title = b.getAttribute('aria-label') || 'Video';
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.loading = 'lazy';
        b.replaceWith(f);
        f.focus();
      });
    });
  }

  function progetto() {
    // Telefono: della relazione si vede il primo paragrafo; il resto si apre con «Leggi tutta la relazione».
    // Senza script il testo resta tutto visibile; su PC e tablet il comando non compare.
    const testo = document.querySelector('.relazione-testo');
    const primo = testo && testo.querySelector('p');
    if (primo) {
      const figli = [...testo.children];
      const resto = figli.slice(figli.indexOf(primo) + 1);
      if (resto.length) {
        resto.forEach((el) => el.classList.add('rel-resto'));
        testo.classList.add('ha-resto');
        const apri = document.createElement('button');
        apri.type = 'button';
        apri.className = 'rel-apri';
        apri.setAttribute('aria-expanded', 'false');
        apri.innerHTML = 'Leggi tutta la relazione <span aria-hidden="true">↓</span>';
        apri.addEventListener('click', () => {
          testo.classList.add('is-aperta');
          apri.setAttribute('aria-expanded', 'true');
          apri.hidden = true;
        });
        testo.after(apri);
      }
    }

    const num = cartiglio && cartiglio.querySelector('[data-campo="num"]');
    const tavole = [...document.querySelectorAll('[data-n]')];
    if (num && tavole.length) osserva(tavole, (el) => riscrivi(num, el.dataset.n));

    // Visore delle tavole
    const visore = document.querySelector('.visore');
    const fonte = document.getElementById('visore-dati');
    if (!visore || !fonte || typeof visore.showModal !== 'function') return;
    const elenco = JSON.parse(fonte.textContent);
    const img = visore.querySelector('[data-visore="img"]');
    const conto = visore.querySelector('[data-visore="n"]');
    const prec = visore.querySelector('[data-visore="prec"]');
    const succ = visore.querySelector('[data-visore="succ"]');
    let i = 0;
    let origine = null;

    const mostra = (k) => {
      i = Math.max(0, Math.min(elenco.length - 1, k));
      const voce = elenco[i];
      img.src = voce.src;
      img.alt = voce.alt || `Tavola ${i + 1}`;
      img.classList.toggle('is-disegno', !!voce.disegno);
      img.style.maxWidth = voce.max ? voce.max + 'px' : '';
      img.style.margin = voce.max ? '0 auto' : '';
      conto.textContent = String(i + 1);
      prec.disabled = i === 0;
      succ.disabled = i === elenco.length - 1;
    };

    document.querySelectorAll('.apri').forEach((b) => {
      b.addEventListener('click', () => {
        origine = b;
        mostra(Number(b.dataset.i));
        visore.showModal();
      });
    });
    prec.addEventListener('click', () => mostra(i - 1));
    succ.addEventListener('click', () => mostra(i + 1));
    visore.querySelector('[data-visore="chiudi"]').addEventListener('click', () => visore.close());
    visore.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); mostra(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); mostra(i + 1); }
    });
    visore.addEventListener('close', () => { if (origine) origine.focus(); });
  }

  function home() {
    const colonnaImg = document.getElementById('colonna-img');
    if (!cartiglio || !colonnaImg) return;

    const campi = {};
    cartiglio.querySelectorAll('[data-campo]').forEach((el) => { campi[el.dataset.campo] = el; });
    const etichette = {};
    cartiglio.querySelectorAll('[data-etichetta]').forEach((el) => { etichette[el.dataset.etichetta] = el; });
    const totale = document.querySelectorAll('.tavola').length;
    const tot = cartiglio.querySelector('.c-tot');
    const LAB_TAVOLA = { esito: 'Esito', ente: 'Ente', luogo: 'Luogo', anno: 'Anno', gruppo: 'Gruppo' };

    const ALBO = {
      num: '', esito: '2 primi premi, 1 secondo posto, 2 terzi posti, 2 quarti posti, 1 quinto posto, 2 menzioni', ente: 'Enti pubblici e committenti privati',
      luogo: 'Italia e Paesi Bassi', anno: '2008–2026', gruppo: '24 concorsi, come capogruppo o in raggruppamento', vinto: false,
      disegno: '', lab: { esito: 'Premi', ente: 'Banditi da', luogo: 'Luoghi', anno: 'Anni', gruppo: 'Totale' }
    };
    const STUDIO = {
      num: '', esito: 'Mario Buonamici Architettura', ente: 'Scuole, spazi pubblici, riuso',
      luogo: 'San Giuliano Terme (PI)', anno: 'Dal 2008', gruppo: '050 817786 · 334 6014650', vinto: false,
      disegno: '', lab: { esito: 'Studio', ente: 'Temi', luogo: 'Sede', anno: 'Concorsi', gruppo: 'Telefono' }
    };

    const PROGETTI = {
      num: '', esito: '2001–2026', ente: 'Enti pubblici, imprese e privati',
      luogo: 'Pisa, Lucca e provincia', anno: '', gruppo: 'Scuole, riuso, residenze, spazi pubblici, interni', vinto: false,
      disegno: '', lab: { esito: 'Progetti', ente: 'Clienti', luogo: 'Luoghi', anno: 'Anni', gruppo: 'Temi' }
    };

    const datiDa = (sez) => {
      if (sez.id === 'progetti') return PROGETTI;
      if (sez.id === 'albo' || sez.classList.contains('altre')) return ALBO;
      if (sez.id === 'contatti') return STUDIO;
      const d = sez.dataset;
      return { num: d.num, esito: d.esito, ente: d.ente, luogo: d.luogo, anno: d.anno, gruppo: d.gruppo,
        vinto: d.vinto === '1', disegno: d.disegno };
    };

    let disegnoBase = '';
    const mostraDisegno = (src) => {
      if (!src) { colonnaImg.classList.add('is-vuota'); return; }
      if (colonnaImg.getAttribute('src') === src && !colonnaImg.classList.contains('is-vuota')) return;
      colonnaImg.classList.add('is-vuota');
      const pre = new Image();
      pre.onload = () => {
        colonnaImg.src = src;
        colonnaImg.width = pre.naturalWidth;
        colonnaImg.height = pre.naturalHeight;
        requestAnimationFrame(() => colonnaImg.classList.remove('is-vuota'));
      };
      pre.src = src;
    };

    const scrivi = (dati) => {
      cartiglio.classList.toggle('is-vinto', !!dati.vinto);
      cartiglio.classList.toggle('is-fuori', !dati.num);
      cartiglio.classList.toggle('senza-anno', !dati.anno);
      const lab = dati.lab || LAB_TAVOLA;
      Object.keys(lab).forEach((k) => { if (etichette[k]) etichette[k].textContent = lab[k]; });
      ['esito', 'ente', 'luogo', 'anno', 'gruppo', 'num'].forEach((k, i) => riscrivi(campi[k], dati[k], i * 40));
      disegnoBase = dati.disegno;
      mostraDisegno(dati.disegno);
    };

    osserva([...document.querySelectorAll('.tavola, .albo, .altre, .studio')], (el) => scrivi(datiDa(el)));
    tot.textContent = '/' + String(totale).padStart(2, '0');

    // Albo: la riga sotto il puntatore o il fuoco mostra il suo render nella colonna
    document.querySelectorAll('.albo-tabella tbody tr[data-img]').forEach((tr) => {
      const mostra = () => mostraDisegno(tr.dataset.img);
      const togli = () => mostraDisegno(disegnoBase);
      tr.addEventListener('mouseenter', mostra);
      tr.addEventListener('mouseleave', togli);
      tr.addEventListener('focusin', mostra);
      tr.addEventListener('focusout', togli);
    });
  }
})();

// Progetti e Concorsi: gli stessi lavori in due viste, Immagini (griglia) o Elenco (tabella con committente ed esito).
// Si vede una vista alla volta; la scelta resta finché si naviga nel sito. Senza script si vedono entrambe.
(() => {
  document.querySelectorAll('.albo-testa').forEach((testa) => {
    const sezione = testa.parentElement;
    const griglia = sezione.querySelector(':scope > .altre-griglia');
    const elenco = sezione.querySelector(':scope > .albo-scorri');
    if (!griglia || !elenco) return;
    const chiave = 'vista-' + location.pathname;
    let salvata = null;
    try { salvata = sessionStorage.getItem(chiave); } catch (e) { /* niente memoria: si parte dalle immagini */ }
    const viste = document.createElement('div');
    viste.className = 'albo-viste';
    viste.setAttribute('role', 'group');
    viste.setAttribute('aria-label', 'Modo di vedere i lavori');
    // Le icone: quattro quadrati per le immagini, tre righe per l'elenco
    const ICONE = {
      immagini: '<rect x="1" y="1" width="5" height="5"/><rect x="8" y="1" width="5" height="5"/><rect x="1" y="8" width="5" height="5"/><rect x="8" y="8" width="5" height="5"/>',
      elenco: '<rect x="1" y="1.5" width="12" height="1.6"/><rect x="1" y="6.2" width="12" height="1.6"/><rect x="1" y="10.9" width="12" height="1.6"/>',
    };
    const bottoni = [['immagini', 'Immagini'], ['elenco', 'Elenco']].map(([v, testo]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.vista = v;
      b.innerHTML = `<svg class="albo-icona" viewBox="0 0 14 14" width="13" height="13" aria-hidden="true" focusable="false">${ICONE[v]}</svg>${testo}`;
      viste.append(b);
      return b;
    });
    const scegli = (v) => {
      griglia.hidden = v !== 'immagini';
      elenco.hidden = v !== 'elenco';
      bottoni.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
      try { sessionStorage.setItem(chiave, v); } catch (e) { /* ignora */ }
    };
    bottoni.forEach((b) => b.addEventListener('click', () => scegli(b.dataset.vista)));
    testa.append(viste);
    scegli(salvata === 'elenco' ? 'elenco' : 'immagini');
  });
})();

// Contatti: del profilo si vedono il nome e il primo paragrafo; il resto si apre cliccando sul nome
// (sottolineato in giallo, con la freccia) o quando compare il ritratto. Senza script il testo resta tutto visibile.
(function () {
  const testo = document.querySelector('.bio-testo');
  const titolo = testo && testo.querySelector('h4');
  const primo = testo && testo.querySelector('p');
  if (!primo || !titolo) return;
  const figli = [...testo.children];
  const resto = figli.slice(figli.indexOf(primo) + 1);
  if (!resto.length) return;
  resto.forEach((el) => el.classList.add('bio-resto'));
  testo.classList.add('ha-resto');
  const nome = document.createElement('button');
  nome.type = 'button';
  nome.className = 'bio-nome';
  nome.setAttribute('aria-expanded', 'false');
  nome.innerHTML = '<span class="bio-nome-testo"></span> <span class="bio-freccia" aria-hidden="true">↓</span>';
  nome.firstChild.textContent = titolo.textContent;
  titolo.textContent = '';
  titolo.appendChild(nome);
  const freccia = nome.querySelector('.bio-freccia');
  const ritratto = document.querySelector('.bio-ritratto');
  let pausa = 0;
  const apriProfilo = (sposta) => {
    if (testo.classList.contains('is-aperta') || Date.now() < pausa) return;
    testo.classList.add('is-aperta');
    nome.setAttribute('aria-expanded', 'true');
    freccia.textContent = '↑';
    if (ritratto) ritratto.classList.add('is-ritratto');
    chiudi.hidden = false;
    if (sposta) {
      resto[0].setAttribute('tabindex', '-1');
      resto[0].focus({ preventScroll: true });
    }
  };
  // Chiusura immediata: torna al primo paragrafo e allo schizzo; dal fondo riporta la pagina sul profilo
  const chiudiProfilo = (risali) => {
    testo.classList.remove('is-aperta');
    if (ritratto) {
      ritratto.classList.add('subito');
      ritratto.classList.remove('is-ritratto');
      requestAnimationFrame(() => requestAnimationFrame(() => ritratto.classList.remove('subito')));
    }
    chiudi.hidden = true;
    nome.setAttribute('aria-expanded', 'false');
    freccia.textContent = '↓';
    pausa = Date.now() + 1500;  // la pagina che scorre non deve riaprirlo passando sotto il mouse
    if (risali) {
      const sez = testo.closest('.bio') || testo;
      const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const y = sez.getBoundingClientRect().top + scrollY - 90;
      if (y < scrollY) window.scrollTo({ top: y, behavior: ridotto ? 'auto' : 'smooth' });
      nome.focus({ preventScroll: true });
    }
  };
  const chiudi = document.createElement('button');
  chiudi.type = 'button';
  chiudi.className = 'bio-chiudi';
  chiudi.hidden = true;
  chiudi.innerHTML = 'Chiudi il profilo <span aria-hidden="true">↑</span>';
  chiudi.addEventListener('click', () => chiudiProfilo(true));
  nome.addEventListener('click', () => {
    if (testo.classList.contains('is-aperta')) chiudiProfilo(false);
    else { pausa = 0; apriProfilo(true); }
  });
  if (ritratto) {
    ritratto.addEventListener('mouseenter', () => apriProfilo(false));
    ritratto.addEventListener('click', () => apriProfilo(false));
  }
  testo.appendChild(chiudi);
})();
