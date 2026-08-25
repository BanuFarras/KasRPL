(() => {
  const LS_KEY = 'kas_kelas_rpl';

  function loadData() {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
    return { anggota: [], transaksi: [], nextAnggotaId: 1, nextTransaksiId: 1 };
  }

  function saveData(data) {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }

  let data = loadData();

  function formatRp(n) {
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function formatDate(d) {
    const dt = new Date(d);
    return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2500);
  }

  // NAV
  const navItems = document.querySelectorAll('.nav-item');
  const pages = document.querySelectorAll('.page');
  const pageTitle = document.getElementById('page-title');

  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const pg = item.dataset.page;
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      pages.forEach(p => p.classList.add('hidden'));
      document.getElementById('page-' + pg).classList.remove('hidden');
      pageTitle.textContent = item.textContent.trim();
      refreshAll();
      closeSidebar();
    });
  });

  // MOBILE MENU
  const hamburger = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  function closeSidebar() {
    sidebar.classList.remove('open');
    hamburger.classList.remove('active');
    overlay.classList.remove('active');
  }

  hamburger.addEventListener('click', () => {
    const isOpen = sidebar.classList.toggle('open');
    hamburger.classList.toggle('active', isOpen);
    overlay.classList.toggle('active', isOpen);
  });

  overlay.addEventListener('click', closeSidebar);

  // DATE
  document.getElementById('current-date').textContent =
    new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // ---- ANGGOTA ----
  const formAnggota = document.getElementById('form-anggota');
  const inputNama = document.getElementById('input-nama');
  const inputNis = document.getElementById('input-nis');
  const inputTagihan = document.getElementById('input-tagihan');

  formAnggota.addEventListener('submit', e => {
    e.preventDefault();
    const nama = inputNama.value.trim();
    const nis = inputNis.value.trim();
    const tagihan = parseInt(inputTagihan.value) || 0;
    if (!nama || !nis || tagihan <= 0) return;

    data.anggota.push({ id: data.nextAnggotaId++, nama, nis, tagihan });
    saveData(data);
    formAnggota.reset();
    refreshAll();
    toast('Anggota berhasil ditambahkan');
  });

  function renderAnggota() {
    const tbody = document.getElementById('list-anggota');
    const empty = document.getElementById('empty-anggota');
    tbody.innerHTML = '';

    if (data.anggota.length === 0) {
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    data.anggota.forEach((a, i) => {
      const totalBayar = data.transaksi
        .filter(t => t.jenis === 'masuk' && t.anggotaId === a.id)
        .reduce((sum, t) => sum + t.jumlah, 0);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${a.nama}</td>
        <td>${a.nis}</td>
        <td>${formatRp(a.tagihan)}</td>
        <td>${formatRp(totalBayar)}</td>
        <td>
          <div class="btn-group">
            <button class="btn btn-danger btn-sm" onclick="window.__hapusAnggota(${a.id})">Hapus</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.__hapusAnggota = function(id) {
    if (!confirm('Yakin hapus anggota ini?')) return;
    data.anggota = data.anggota.filter(a => a.id !== id);
    data.transaksi = data.transaksi.filter(t => t.anggotaId !== id);
    saveData(data);
    refreshAll();
    toast('Anggota dihapus');
  };

  // ---- TRANSAKSI ----
  const formTransaksi = document.getElementById('form-transaksi');
  const inputJenis = document.getElementById('input-jenis');
  const inputTanggal = document.getElementById('input-tanggal');
  const inputAnggotaRef = document.getElementById('input-anggota-ref');
  const inputKeterangan = document.getElementById('input-keterangan');
  const inputJumlah = document.getElementById('input-jumlah');

  inputJenis.value = '';
  inputTanggal.value = new Date().toISOString().split('T')[0];

  inputJenis.addEventListener('change', () => {
    if (inputJenis.value === 'masuk') {
      inputAnggotaRef.classList.remove('hidden');
      inputAnggotaRef.required = true;
      populateAnggotaSelect(inputAnggotaRef);
    } else {
      inputAnggotaRef.classList.add('hidden');
      inputAnggotaRef.required = false;
      inputAnggotaRef.value = '';
    }
  });

  function populateAnggotaSelect(sel, selectedId) {
    const current = sel.value;
    sel.innerHTML = '<option value="">-- Pilih Anggota --</option>';
    data.anggota.forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = a.nama + ' (' + a.nis + ')';
      if (a.id == selectedId) opt.selected = true;
      sel.appendChild(opt);
    });
    if (current && !sel.querySelector(`option[value="${current}"]`)) {
      sel.value = '';
    }
  }

  formTransaksi.addEventListener('submit', e => {
    e.preventDefault();
    const jenis = inputJenis.value;
    const tanggal = inputTanggal.value;
    const anggotaId = jenis === 'masuk' ? parseInt(inputAnggotaRef.value) : null;
    const keterangan = inputKeterangan.value.trim();
    const jumlah = parseInt(inputJumlah.value) || 0;

    if (!jenis || !tanggal || !keterangan || jumlah <= 0) return;
    if (jenis === 'masuk' && !anggotaId) { toast('Pilih anggota terlebih dahulu'); return; }

    data.transaksi.push({
      id: data.nextTransaksiId++,
      jenis,
      tanggal,
      anggotaId,
      keterangan,
      jumlah
    });
    saveData(data);
    formTransaksi.reset();
    inputJenis.value = '';
    inputTanggal.value = new Date().toISOString().split('T')[0];
    inputAnggotaRef.classList.add('hidden');
    refreshAll();
    toast('Transaksi berhasil dicatat');
  });

  function renderRiwayat(filter) {
    const tbody = document.getElementById('list-riwayat');
    const empty = document.getElementById('empty-riwayat');
    tbody.innerHTML = '';

    let list = [...data.transaksi].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id);

    if (filter) {
      if (filter.jenis && filter.jenis !== 'semua') {
        list = list.filter(t => t.jenis === filter.jenis);
      }
      if (filter.bulan) {
        list = list.filter(t => t.tanggal.startsWith(filter.bulan));
      }
    }

    if (list.length === 0) {
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    list.forEach((t, i) => {
      const anggota = t.anggotaId ? data.anggota.find(a => a.id === t.anggotaId) : null;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${formatDate(t.tanggal)}</td>
        <td><span class="badge badge-${t.jenis}">${t.jenis === 'masuk' ? 'Masuk' : 'Keluar'}</span></td>
        <td>${anggota ? anggota.nama : '-'}</td>
        <td>${t.keterangan}</td>
        <td>${formatRp(t.jumlah)}</td>
        <td>
          <div class="btn-group">
            <button class="btn btn-secondary btn-sm" onclick="window.__editTransaksi(${t.id})">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="window.__hapusTransaksi(${t.id})">Hapus</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.__hapusTransaksi = function(id) {
    if (!confirm('Yakin hapus transaksi ini?')) return;
    data.transaksi = data.transaksi.filter(t => t.id !== id);
    saveData(data);
    refreshAll();
    toast('Transaksi dihapus');
  };

  window.__editTransaksi = function(id) {
    const t = data.transaksi.find(x => x.id === id);
    if (!t) return;
    document.getElementById('edit-id').value = t.id;
    document.getElementById('edit-jenis').value = t.jenis;
    document.getElementById('edit-tanggal').value = t.tanggal;
    document.getElementById('edit-keterangan').value = t.keterangan;
    document.getElementById('edit-jumlah').value = t.jumlah;

    const sel = document.getElementById('edit-anggota-ref');
    populateAnggotaSelect(sel, t.anggotaId);

    document.getElementById('modal-edit-transaksi').classList.remove('hidden');
  };

  document.getElementById('btn-batal-edit').addEventListener('click', () => {
    document.getElementById('modal-edit-transaksi').classList.add('hidden');
  });

  document.getElementById('form-edit-transaksi').addEventListener('submit', e => {
    e.preventDefault();
    const id = parseInt(document.getElementById('edit-id').value);
    const t = data.transaksi.find(x => x.id === id);
    if (!t) return;
    t.jenis = document.getElementById('edit-jenis').value;
    t.tanggal = document.getElementById('edit-tanggal').value;
    t.keterangan = document.getElementById('edit-keterangan').value.trim();
    t.jumlah = parseInt(document.getElementById('edit-jumlah').value) || 0;
    t.anggotaId = t.jenis === 'masuk' ? parseInt(document.getElementById('edit-anggota-ref').value) : null;
    saveData(data);
    document.getElementById('modal-edit-transaksi').classList.add('hidden');
    refreshAll();
    toast('Transaksi diperbarui');
  });

  // ---- DASHBOARD ----
  function renderDashboard() {
    const totalMasuk = data.transaksi.filter(t => t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0);
    const totalKeluar = data.transaksi.filter(t => t.jenis === 'keluar').reduce((s, t) => s + t.jumlah, 0);
    const saldo = totalMasuk - totalKeluar;

    document.getElementById('total-saldo').textContent = formatRp(saldo);
    document.getElementById('total-masuk').textContent = formatRp(totalMasuk);
    document.getElementById('total-keluar').textContent = formatRp(totalKeluar);
    document.getElementById('total-anggota').textContent = data.anggota.length;

    // Recent transactions
    const recent = [...data.transaksi]
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id)
      .slice(0, 5);
    const recentTbody = document.getElementById('recent-transactions');
    const emptyDash = document.getElementById('empty-dashboard');
    recentTbody.innerHTML = '';
    if (recent.length === 0) {
      emptyDash.style.display = 'block';
    } else {
      emptyDash.style.display = 'none';
      recent.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${formatDate(t.tanggal)}</td>
          <td>${t.keterangan}</td>
          <td><span class="badge badge-${t.jenis}">${t.jenis === 'masuk' ? '+' : '-'}${formatRp(t.jumlah)}</span></td>
        `;
        recentTbody.appendChild(tr);
      });
    }

    // Member balance
    const balTbody = document.getElementById('member-balance');
    const emptyBal = document.getElementById('empty-balance');
    balTbody.innerHTML = '';
    if (data.anggota.length === 0) {
      emptyBal.style.display = 'block';
    } else {
      emptyBal.style.display = 'none';
      data.anggota.forEach(a => {
        const bayar = data.transaksi
          .filter(t => t.jenis === 'masuk' && t.anggotaId === a.id)
          .reduce((s, t) => s + t.jumlah, 0);
        const sisa = Math.max(a.tagihan - bayar, 0);
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${a.nama}</td>
          <td>${formatRp(bayar)}</td>
          <td>${formatRp(a.tagihan)}</td>
          <td style="color:${sisa > 0 ? 'var(--danger)' : 'var(--success)'}; font-weight:600">${formatRp(sisa)}</td>
        `;
        balTbody.appendChild(tr);
      });
    }
  }

  // ---- FILTER ----
  let currentFilter = null;
  document.getElementById('btn-filter').addEventListener('click', () => {
    currentFilter = {
      jenis: document.getElementById('filter-jenis').value,
      bulan: document.getElementById('filter-bulan').value
    };
    renderRiwayat(currentFilter);
  });

  document.getElementById('btn-reset-filter').addEventListener('click', () => {
    document.getElementById('filter-jenis').value = 'semua';
    document.getElementById('filter-bulan').value = '';
    currentFilter = null;
    renderRiwayat();
  });

  // ---- EXPORT CSV ----
  document.getElementById('btn-export-csv').addEventListener('click', () => {
    const list = [...data.transaksi].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    if (list.length === 0) { toast('Tidak ada data untuk diexport'); return; }

    let csv = 'No,Tanggal,Jenis,Anggota,Keterangan,Jumlah\n';
    list.forEach((t, i) => {
      const anggota = t.anggotaId ? data.anggota.find(a => a.id === t.anggotaId) : null;
      csv += `${i + 1},${t.tanggal},${t.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'},${anggota ? anggota.nama : '-'},${t.keterangan},${t.jumlah}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'riwayat-kas-kelas-rpl.csv';
    a.click();
    toast('CSV berhasil diexport');
  });

  // ---- REFRESH ----
  function refreshAll() {
    renderDashboard();
    renderAnggota();
    renderRiwayat(currentFilter);
    populateAnggotaSelect(inputAnggotaRef);
  }

  refreshAll();
})();
