import { getPool } from './db';

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

/**
 * Algoritma Alokasi FEFO dengan Transaksi ACID + Row Lock (FOR UPDATE)
 * Sesuai Pseudocode Tabel 4.9 dan Kueri Tabel 4.27 Skripsi.
 */
export async function allocateFefoWithLock({
  idBahan,
  jumlahDiminta,
  tanggalKeluar,
  bagian,
  keterangan = '',
  idPengguna
}) {
  const qty = round2(jumlahDiminta);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw Object.assign(new Error('Jumlah bahan keluar harus lebih dari 0.'), { statusCode: 400 });
  }

  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();

    // 1. Tandai otomatis batch yang sudah melewati tanggal transaksi menjadi kedaluwarsa
    await conn.query(
      `UPDATE batch
       SET status = 'kedaluwarsa'
       WHERE id_bahan = ? AND sisa_stok > 0 AND status = 'tersedia' AND tanggal_kedaluwarsa < ?`,
      [idBahan, tanggalKeluar]
    );

    // 2. Ambil batch tersedia & belum kedaluwarsa dengan penguncian baris FOR UPDATE
    const [candidates] = await conn.query(
      `SELECT id_batch, no_batch, tanggal_masuk, tanggal_kedaluwarsa, sisa_stok
       FROM batch
       WHERE id_bahan = ?
         AND sisa_stok > 0
         AND status = 'tersedia'
         AND tanggal_kedaluwarsa >= ?
       ORDER BY tanggal_kedaluwarsa ASC, tanggal_masuk ASC
       FOR UPDATE`,
      [idBahan, tanggalKeluar]
    );

    const totalTersedia = round2(candidates.reduce((sum, b) => sum + Number(b.sisa_stok), 0));
    if (totalTersedia < qty) {
      await conn.rollback();
      throw Object.assign(
        new Error(`Stok tidak mencukupi. Total stok layak pakai hanya ${totalTersedia} (batch kedaluwarsa tidak dihitung).`),
        { statusCode: 422 }
      );
    }

    // 3. Alokasi berurutan multi-batch
    let sisaKebutuhan = qty;
    const allocations = [];

    for (const batch of candidates) {
      if (sisaKebutuhan <= 0) break;
      const sebelum = round2(batch.sisa_stok);
      const diambil = round2(Math.min(sebelum, sisaKebutuhan));
      const sesudah = round2(sebelum - diambil);
      const statusBaru = sesudah === 0 ? 'habis' : 'tersedia';

      await conn.query(
        `UPDATE batch SET sisa_stok = ?, status = ? WHERE id_batch = ?`,
        [sesudah, statusBaru, batch.id_batch]
      );

      await conn.query(
        `INSERT INTO barang_keluar (id_batch, id_pengguna, tanggal_keluar, jumlah, bagian, keterangan)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [batch.id_batch, idPengguna, tanggalKeluar, diambil, bagian, keterangan]
      );

      allocations.push({
        urutan: allocations.length + 1,
        id_batch: batch.id_batch,
        no_batch: batch.no_batch,
        tanggal_kedaluwarsa: batch.tanggal_kedaluwarsa,
        sisa_sebelum: sebelum,
        diambil,
        sisa_sesudah: sesudah,
        status_akhir: statusBaru
      });

      sisaKebutuhan = round2(sisaKebutuhan - diambil);
    }

    await conn.commit();
    return { ok: true, allocations, totalTersedia };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
