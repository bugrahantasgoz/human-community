import {
  istanbulParts, GUNLER, activityAt, KATEGORI, currentState, decisionEffects,
  evaluatePanel, YAS_GRUPLARI, yasGrubu
} from './core/index.js';

{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RENK = { uyku: '#3a5190', is: '#e0115f', okul: '#ff6f9f', ders_calisma: '#ff9fbf', yol: '#f2b705', ekran: '#4fd1c5', dinlenme: '#8fd3a8', aile: '#b58cf0', yemek: '#f08a4b', diger: '#7f8db3' };
  const renk = (k) => RENK[k] || RENK.diger;
  const SAYFA = 36;
  let P = [], gorunen = 0, filtreli = [], acik = null, gunSecim = null;
  const durum = { yas: '' };

  async function yukle() {
    const r = await fetch('data/personas.json');
    const okuyucu = r.body?.getReader?.();
    if (!okuyucu) return r.json();
    const parcalar = []; let alinan = 0;
    for (;;) {
      const { done, value } = await okuyucu.read();
      if (done) break;
      parcalar.push(value); alinan += value.length;
      $('yukle').textContent = `Panel yükleniyor… ${(alinan / 1048576).toFixed(1)} MB alındı`;
    }
    const tum = new Uint8Array(alinan); let o = 0;
    for (const p of parcalar) { tum.set(p, o); o += p.length; }
    return JSON.parse(new TextDecoder().decode(tum));
  }

  function saatYaz() {
    const t = istanbulParts();
    $('saat').textContent = `${P.length} kurgusal kişi · İstanbul saati ${t.hm}, ${GUNLER[t.wd]}${t.wd === 0 || t.wd === 6 ? ' (hafta sonu programı)' : ''}`;
  }

  function simdiCiz() {
    const t = istanbulParts();
    const say = {};
    for (const p of P) { const k = activityAt(p, t).kategori; say[k] = (say[k] || 0) + 1; }
    const sirali = Object.entries(say).sort((a, b) => b[1] - a[1]);
    const ekran = P.filter((p) => ['ekran', 'dinlenme', 'yol', 'ogle_arasi'].includes(activityAt(p, t).kategori)).length;
    $('simdi').innerHTML = `
      <div class="ozet3">
        <div><b class="buyuk">${say.uyku || 0}</b>kişi şu an uyuyor</div>
        <div><b class="buyuk">${(say.is || 0) + (say.okul || 0)}</b>kişi işte ya da okulda</div>
        <div><b class="buyuk">${ekran}</b>kişi telefona bakabilecek durumda</div>
      </div>
      <div class="cubuk" role="img" aria-label="Panelin şu an ne yaptığı">${sirali.map(([k, v]) => `<span style="width:${(v / P.length) * 100}%;background:${renk(k)}" title="${esc(KATEGORI[k] || k)}: ${v}"></span>`).join('')}</div>
      <ul class="efsane">${sirali.map(([k, v]) => `<li><button type="button" data-k="${esc(k)}"><i style="background:${renk(k)}"></i><b>${esc(KATEGORI[k] || k)}</b> ${v}</button></li>`).join('')}</ul>`;
    const sel = $('f-simdi'); const secili = sel.value;
    sel.innerHTML = '<option value="">Hepsi</option>' + sirali.map(([k, v]) => `<option value="${esc(k)}">${esc(KATEGORI[k] || k)} (${v})</option>`).join('');
    if (say[secili]) sel.value = secili;
  }

  function filtrele() {
    const q = $('f-ara').value.trim().toLocaleLowerCase('tr');
    const c = $('f-cins').value, g = $('f-gelir').value, b = $('f-bolge').value, s = $('f-simdi').value;
    const t = istanbulParts();
    filtreli = P.filter((p) => {
      if (durum.yas && yasGrubu(p.yas) !== durum.yas) return false;
      if (c && p.cinsiyet !== c) return false;
      if (g && p.gelir_bandi !== g) return false;
      if (b && p.bolge !== b) return false;
      if (s && activityAt(p, t).kategori !== s) return false;
      if (q) {
        if (!p.__ara) Object.defineProperty(p, '__ara', { value: [p.ad, p.soyad, p.meslek, p.sehir, p.ilce, p.bolge, p.sektor, p.meta.ilgi_alanlari.join(' '), p.detay.hobiler.join(' '), p.id].join(' ').toLocaleLowerCase('tr') });
        if (!q.split(/\s+/).every((w) => p.__ara.includes(w))) return false;
      }
      return true;
    });
    gorunen = 0; $('liste').innerHTML = '';
    $('sayac').textContent = `${filtreli.length} kişi gösteriliyor`;
    dahaCiz();
  }

  function kart(p, t) {
    const a = activityAt(p, t);
    return `<button type="button" class="kart" data-id="${esc(p.id)}">
      <h3>${esc(p.ad)} ${esc(p.soyad)}, ${esc(p.yas)}</h3>
      <span class="mes">${esc(p.meslek)}</span>
      <span class="cips"><span class="cip">${esc(p.ilce)}, ${esc(p.sehir)}</span><span class="cip g">Gelir ${esc(p.gelir_bandi)}</span><span class="cip">${esc(p.medeni_durum)}</span></span>
      <span class="an"><b>Şu an:</b> ${esc(a.etiket)} · ${esc(a.current.aktivite)}</span>
      <span class="mes">Ruh hali: ${esc(p.guncel_durum.ruh_hali)}</span>
    </button>`;
  }

  function dahaCiz() {
    const t = istanbulParts();
    const dilim = filtreli.slice(gorunen, gorunen + SAYFA);
    $('liste').insertAdjacentHTML('beforeend', dilim.map((p) => kart(p, t)).join(''));
    gorunen += dilim.length;
    $('daha').hidden = gorunen >= filtreli.length;
    $('daha').textContent = `Daha fazla göster (${filtreli.length - gorunen} kişi kaldı)`;
  }

  function kartlariTazele() {
    const t = istanbulParts();
    document.querySelectorAll('#liste .kart').forEach((el) => {
      const p = P.find((x) => x.id === el.dataset.id); if (!p) return;
      const a = activityAt(p, t);
      el.querySelector('.an').innerHTML = `<b>Şu an:</b> ${esc(a.etiket)} · ${esc(a.current.aktivite)}`;
    });
  }

  const metre = (ad, v, max = 5, m = false) => `<div class="metre"><span>${esc(ad)}</span><span class="yol"><i class="${m ? 'm' : ''}" style="width:${(v / max) * 100}%"></i></span><span>${esc(v)}</span></div>`;
  const liste = (a) => (a || []).map(esc).join(', ');
  const SEV = { yemek: 'Yemek', markalar: 'Markalar', muzik: 'Müzik', mekanlar: 'Mekânlar', dizi_medya: 'Dizi ve medya', diger: 'Diğer' };

  function anlikBlok(p) {
    const st = currentState(p); const ef = decisionEffects(p, st);
    return `<section class="blok anlik"><h3>Şu an</h3>
      <p class="alinti">${esc(ef.cumle)}</p>
      <p><b>Bu hafta:</b> ${esc(p.guncel_durum.son_yasadiklari)}</p>
      <div class="iki"><div>
        ${metre('Stres', st.stres, 5, true)}${metre('Yorgunluk', st.yorgunluk, 5, true)}${metre('Zaman baskısı', st.zaman_baskisi, 5, true)}${metre('Para rahatlığı', st.likidite)}${metre('Dikkat', st.dikkat_kapasitesi)}
      </div><div>
        ${st.zaman_damgasi.tz !== 'Europe/Istanbul' ? `<p><b>Yerel saat:</b> ${esc(st.zaman_damgasi.hm)} (${esc(p.sehir)})</p>` : ''}<p><b>Dikkat:</b> ${esc(st.dikkat)}${st.para_notu ? ` · <b>Para:</b> ${esc(st.para_notu)}` : ''}</p>
        <p><b>Reklam görme ihtimali:</b> ${Math.round(st.etkinlik.reklamGorme * 100)}%</p>
        <p><b>Sonraki:</b> ${st.etkinlik.next ? `${esc(st.etkinlik.next.saat)} ${esc(st.etkinlik.next.aktivite)}` : 'gün bitiyor'}</p>
      </div></div>
      ${ef.notlar.length ? `<ul class="notlar">${ef.notlar.map((n) => `<li>${esc(n.etki)}${n.kaynak ? ` <small>(${esc(n.kaynak)})</small>` : ''}</li>`).join('')}</ul>` : ''}
    </section>`;
  }

  function gunBlok(p) {
    const t = istanbulParts();
    const a = activityAt(p, t);
    const hs = gunSecim ?? a.weekend;
    const l = hs ? p.detay.tipik_gun_hafta_sonu : p.detay.tipik_gun_hafta_ici;
    return `<section class="blok" id="gun-blok"><h3>Saat saat bir günü</h3>
      <div class="secim"><button type="button" data-gun="0" aria-pressed="${!hs}">Hafta içi</button><button type="button" data-gun="1" aria-pressed="${hs}">Hafta sonu</button></div>
      <ol class="gun">${l.map((x, i) => `<li class="${hs === a.weekend && i === a.idx ? 'su' : ''}"><time>${esc(x.saat)}</time><span>${esc(x.aktivite)} <span class="kat">· ${esc(KATEGORI[x.kategori] || x.kategori)}</span></span></li>`).join('')}</ol></section>`;
  }

  function detayAc(id, odak = true) {
    const p = P.find((x) => x.id === id); if (!p) return;
    acik = p; gunSecim = null;
    const d = p.detay, k = p.karar_profili, m = p.meta;
    $('d-icerik').innerHTML = `
      <div class="d-bas"><button type="button" class="kapat" id="kapat">Kapat</button>
        <h2 id="d-ad">${esc(p.ad)} ${esc(p.soyad)}, ${esc(p.yas)}</h2>
        <p>${esc(p.meslek)} · ${esc(p.ilce)}, ${esc(p.sehir)} (${esc(p.bolge)}) · ${esc(p.id)}</p>
      </div>
      <div class="d-govde">
        <div id="anlik">${anlikBlok(p)}</div>
        <section class="blok"><p>${esc(p.ozet)}</p><p class="alinti">“${esc(String(p.tipik_itiraz).replace(/^["“]|["”]$/g, ''))}”</p></section>
        <section class="blok"><dl class="tbl">
          <dt>Cinsiyet</dt><dd>${esc(p.cinsiyet)}</dd><dt>Eğitim</dt><dd>${esc(p.egitim)}</dd>
          <dt>Medeni durum</dt><dd>${esc(p.medeni_durum)}</dd><dt>Hane</dt><dd>${esc(p.hane)}</dd>
          <dt>Gelir</dt><dd>${esc(p.gelir_bandi)} · ${esc(p.gelir_aciklama)}</dd><dt>Yerleşim</dt><dd>${esc(p.yerlesim)}, ${esc(p.ulke)}</dd>
          <dt>Teknoloji</dt><dd>${esc(p.teknoloji_puani)}/5 · ${liste(p.platformlar)}</dd><dt>Kişilik</dt><dd>${esc(p.kisilik_degerler)}</dd>
        </dl></section>
        <section class="blok"><h3>Hayat hikâyesi</h3><p>${esc(d.hayat_hikayesi)}</p><p><b>Kişilik:</b> ${liste(d.kisilik_ozellikleri)}</p></section>
        <div class="iki">
          <section class="blok"><h3>İş hayatı</h3><p>${esc(d.is_hayati)}</p></section>
          <section class="blok"><h3>Aile ve ilişkiler</h3><p>${esc(d.aile_iliskiler)}</p></section>
          <section class="blok"><h3>Para durumu</h3><p>${esc(d.para_durumu)}</p></section>
          <section class="blok"><h3>Medya ve sosyal medya</h3><p>${esc(d.medya_sosyal_medya)}</p></section>
        </div>
        <div class="iki">
          <section class="blok"><h3>Sevdikleri</h3><dl class="tbl">${Object.entries(SEV).map(([a, b]) => d.sevdikleri[a]?.length ? `<dt>${b}</dt><dd>${liste(d.sevdikleri[a])}</dd>` : '').join('')}</dl></section>
          <section class="blok"><h3>Sevmedikleri</h3><dl class="tbl">${Object.entries(SEV).map(([a, b]) => d.sevmedikleri[a]?.length ? `<dt>${b}</dt><dd>${liste(d.sevmedikleri[a])}</dd>` : '').join('')}</dl></section>
        </div>
        <section class="blok"><dl class="tbl"><dt>Hobiler</dt><dd>${liste(d.hobiler)}</dd><dt>Hayaller</dt><dd>${liste(d.hayaller)}</dd><dt>Korkular, dertler</dt><dd>${liste(d.korkular_dertler)}</dd><dt>Hayal kırıklıkları</dt><dd>${esc(d.hayal_kirikliklari)}</dd></dl></section>
        ${gunBlok(p)}
        <section class="blok"><h3>Nasıl karar verir</h3><p>${esc(d.satin_alma_karari)}</p><p><b>Alışkanlık:</b> ${esc(p.satin_alma_aliskanligi)}</p>
          <div class="iki"><div>${metre('Fiyat hassasiyeti', k.fiyat_hassasiyeti)}${metre('Dürtüsellik', k.durtusellik)}${metre('Sosyal kanıt', k.sosyal_kanit_etkisi)}${metre('Marka sadakati', k.marka_sadakati)}</div>
          <div>${metre('Risk toleransı', k.risk_toleransi)}${metre('Kayıptan kaçınma', k.kayiptan_kacinma)}${metre('Bilgi arama', k.bilgi_arama)}${metre('Stres tabanı', k.stres_tabani)}</div></div>
          <p>${esc(k.aciklama)}${k.maas_gunu ? ` Para her ayın ${esc(k.maas_gunu)}. günü giriyor.` : ''}</p></section>
        <section class="blok"><h3>Meta hedefleme</h3><dl class="tbl">
          <dt>Yaş</dt><dd>${esc(m.yas)}</dd><dt>Cinsiyet</dt><dd>${esc(m.cinsiyet)}</dd><dt>Konum</dt><dd>${esc(m.konum)}</dd><dt>Dil</dt><dd>${esc(m.dil)}</dd>
          <dt>İlişki durumu</dt><dd>${esc(m.iliski_durumu)}</dd><dt>Eğitim</dt><dd>${esc(m.egitim)}</dd><dt>İş, sektör</dt><dd>${esc(m.is_unvani_sektor)}</dd>
          <dt>İlgi alanları</dt><dd>${liste(m.ilgi_alanlari)}</dd><dt>Davranışlar</dt><dd>${liste(m.davranislar)}</dd><dt>Kitle notu</dt><dd>${esc(m.kitle_notu)}</dd>
        </dl></section>
      </div>`;
    $('detay').hidden = false;
    document.body.style.overflow = 'hidden';
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    if (odak) $('d-icerik').focus();
    $('d-icerik').scrollTop = 0;
  }

  function detayKapat() {
    $('detay').hidden = true; acik = null; document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname + location.search + '#kisiler');
  }

  function sekme(ad) {
    $('v-kisiler').hidden = ad !== 'kisiler'; $('v-fikir').hidden = ad !== 'fikir';
    $('tab-kisiler').classList.toggle('on', ad === 'kisiler'); $('tab-fikir').classList.toggle('on', ad === 'fikir');
  }

  function rota() {
    const h = location.hash.slice(1);
    if (/^P\d{3}$/.test(h)) { sekme('kisiler'); detayAc(h, false); }
    else { if (!$('detay').hidden) { $('detay').hidden = true; document.body.style.overflow = ''; } sekme(h === 'fikir' ? 'fikir' : 'kisiler'); }
  }

  const bar = (ad, v, max, ek = '', m = false) => `<div class="bar"><span>${esc(ad)}</span><span class="yol"><i class="${m ? 'm' : ''}" style="width:${max ? (v / max) * 100 : 0}%"></i></span><span>${esc(ek || v)}</span></div>`;
  let sonOzet = '';

  function degerlendir() {
    const sec = (id) => $(id).checked;
    const z = $('i-zaman').value;
    const tarih = z ? new Date(z + ':00+03:00') : new Date();
    const fikir = {
      baslik: $('i-baslik').value.trim() || 'Adsız fikir', aciklama: $('i-aciklama').value.trim(), kategori: $('i-kategori').value.trim(),
      fiyat_tl: Number($('i-fiyat').value) || 0, kanal: $('i-kanal').value || null,
      hedef_yas: [Number($('i-ymin').value) || 13, Number($('i-ymax').value) || 99],
      ozellikler: { indirim: sec('o-indirim'), sosyal_kanit: sec('o-sosyal'), aciliyet: sec('o-aciliyet'), ucretsiz_deneme: sec('o-deneme'), taksit: sec('o-taksit'), yeni_marka: sec('o-yeni'), premium: sec('o-premium'), yerli: sec('o-yerli'), surdurulebilir: sec('o-cevre') }
    };
    const r = evaluatePanel(P, fikir, tarih);
    const hedef = r.sonuclar.filter((x) => x.hedefte);
    const maxD = Math.max(...r.dagilim, 1);
    const t = istanbulParts(tarih);
    sonOzet = [`Fikir: ${r.fikir}`, `Zaman: ${GUNLER[t.wd]} ${t.hm} (İstanbul)`, `Ortalama puan: ${r.ortalama}/10 (${r.kisi} kişi)`,
      `Niyet: alır ${r.niyet.alır}, belki ${r.niyet.belki}, almaz ${r.niyet.almaz}`,
      'Yaş grubuna göre: ' + Object.entries(r.yas_grubuna_gore).map(([k, v]) => `${k} ${v.ortalama}`).join(', '),
      'En sık itirazlar: ' + r.en_sik_itirazlar.map((x) => `${x.itiraz} (${x.kisi})`).join('; '),
      'Öneriler: ' + r.oneriler.join(' '), r.not].join('\n');
    $('sonuc').innerHTML = `
      <section class="blok"><h2>Ortalama ${esc(r.ortalama)} / 10</h2>
        <p>${esc(GUNLER[t.wd])} ${esc(t.hm)} itibarıyla ${r.kisi} kişinin anlık durumu hesaba katıldı. Hedef yaş aralığında ${hedef.length} kişi var${r.kanalda_olmayan ? `; ${r.kanalda_olmayan} kişi seçilen kanalı kullanmıyor` : ''}.</p>
        <div class="dagilim" role="img" aria-label="Puan dağılımı">${r.dagilim.map((v, i) => `<div><span>${v}</span><i style="height:${(v / maxD) * 85}%"></i><span>${i + 1}</span></div>`).join('')}</div>
        <p><button type="button" class="ana" id="kopyala">Özeti kopyala</button> <span id="kopya-not" class="ipucu"></span></p>
      </section>
      <div class="iki">
        <section class="blok"><h3>Satın alma niyeti</h3>${bar('Alır', r.niyet.alır, r.kisi, '', true)}${bar('Belki', r.niyet.belki, r.kisi)}${bar('Almaz', r.niyet.almaz, r.kisi)}</section>
        <section class="blok"><h3>Yaş grubuna göre</h3>${Object.entries(r.yas_grubuna_gore).map(([k, v]) => bar(k, v.ortalama, 10, String(v.ortalama))).join('')}</section>
        <section class="blok"><h3>Gelir bandına göre</h3>${['D', 'A-O', 'O', 'O-Ü', 'Ü'].filter((k) => r.gelire_gore[k]).map((k) => bar(k, r.gelire_gore[k].ortalama, 10, String(r.gelire_gore[k].ortalama))).join('')}</section>
        <section class="blok"><h3>En sık itirazlar</h3><ol>${r.en_sik_itirazlar.map((x) => `<li>${esc(x.itiraz)} (${x.kisi} kişi)</li>`).join('')}</ol></section>
      </div>
      <section class="blok"><h3>En çok ve en az sevenler</h3><p><b>Sevenler:</b> ${r.en_cok_seven_segmentler.map((s) => `${esc(s.segment)} (${s.ortalama})`).join(', ')}</p><p><b>Sevmeyenler:</b> ${r.en_az_seven_segmentler.map((s) => `${esc(s.segment)} (${s.ortalama})`).join(', ')}</p></section>
      <section class="blok"><h3>Öneriler</h3><ol>${r.oneriler.map((o) => `<li>${esc(o)}</li>`).join('')}</ol><p class="ipucu">${esc(r.not)} Puanlar kural tabanlı bir ön modelden gelir; ayrıntı için kişinin profiline bakın.</p></section>
      <section class="blok"><h3>Kişi kişi sonuçlar</h3><div class="scroll"><table class="stack" id="sonuc-tablo"><thead><tr><th>Kişi</th><th>Puan</th><th>Niyet</th><th>Gerekçe</th><th>Anlık durumun etkisi</th></tr></thead><tbody>
        ${[...r.sonuclar].sort((a, b) => b.puan - a.puan).map((x) => `<tr><td data-l="Kişi"><a href="#${esc(x.id)}">${esc(x.ad)}</a>, ${esc(x.yas)} · ${esc(x.gelir_bandi)}</td><td data-l="Puan">${esc(x.puan)}</td><td data-l="Niyet">${esc(x.niyet)}</td><td data-l="Gerekçe">${esc(x.gerekce)}</td><td data-l="Durum">${esc(x.durum_etkisi)}</td></tr>`).join('')}
      </tbody></table></div></section>`;
    $('kopyala').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(sonOzet); $('kopya-not').textContent = 'Kopyalandı.'; }
      catch { $('kopya-not').textContent = 'Kopyalanamadı; metni elle seçebilirsiniz.'; }
    });
  }

  async function basla() {
    try { P = await yukle(); }
    catch (e) { $('yukle').textContent = 'Panel verisi yüklenemedi. Sayfayı bir sunucu üzerinden açın (README).'; return; }
    $('f-yas').innerHTML = ['', ...YAS_GRUPLARI.map((g) => g.ad)].map((g) => `<button type="button" data-yas="${esc(g)}" aria-pressed="${g === ''}">${g ? esc(g) : 'Tüm yaşlar'}</button>`).join('');
    const bolgeler = [...new Set(P.map((p) => p.bolge))].sort((a, b) => a.localeCompare(b, 'tr'));
    $('f-bolge').insertAdjacentHTML('beforeend', bolgeler.map((b) => `<option>${esc(b)}</option>`).join(''));
    saatYaz(); simdiCiz(); filtrele(); rota();
    $('f-yas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; durum.yas = b.dataset.yas; $('f-yas').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); filtrele(); });
    for (const id of ['f-ara', 'f-cins', 'f-gelir', 'f-bolge', 'f-simdi']) $(id).addEventListener('input', filtrele);
    $('simdi').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; $('f-simdi').value = b.dataset.k; sekme('kisiler'); history.replaceState(null, '', '#kisiler'); filtrele(); $('filtre').scrollIntoView({ block: 'start' }); });
    $('liste').addEventListener('click', (e) => { const k = e.target.closest('.kart'); if (k) detayAc(k.dataset.id); });
    $('daha').addEventListener('click', dahaCiz);
    $('kapak').addEventListener('click', detayKapat);
    $('d-icerik').addEventListener('click', (e) => {
      if (e.target.id === 'kapat') detayKapat();
      const g = e.target.closest('button[data-gun]');
      if (g && acik) { gunSecim = g.dataset.gun === '1'; $('gun-blok').outerHTML = gunBlok(acik); }
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('detay').hidden) detayKapat(); });
    addEventListener('hashchange', rota);
    $('degerlendir').addEventListener('click', degerlendir);
    addEventListener('claude:export', (e) => e.detail.setRows('#liste', filtreli.map((p) => ({
      Kimlik: p.id, Ad: `${p.ad} ${p.soyad}`, Yaş: p.yas, Cinsiyet: p.cinsiyet, Şehir: `${p.ilce}, ${p.sehir}`, Meslek: p.meslek,
      Gelir: p.gelir_bandi, 'Medeni durum': p.medeni_durum, Özet: p.ozet, 'Ruh hali': p.guncel_durum.ruh_hali
    }))));
    setInterval(() => { saatYaz(); simdiCiz(); kartlariTazele(); if (acik) { $('anlik').innerHTML = anlikBlok(acik); if (gunSecim === null) $('gun-blok').outerHTML = gunBlok(acik); } }, 60000);
  }
  basla();
}
