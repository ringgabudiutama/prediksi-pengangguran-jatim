# Prediksi Pengangguran Jawa Timur 2026

![Prediksi Pengangguran Jawa Timur 2026](docs/gambar/sampul.jpg)

Dashboard data science yang menebak tingkat pengangguran 38 daerah di Jawa Timur, lengkap dengan ujian seberapa jauh tebakannya meleset.

| | |
| --- | --- |
| **Peran** | Data science dan visualisasi |
| **Teknologi** | Python, pandas, scikit-learn, D3.js |
| **Data** | BPS Jawa Timur, 38 kabupaten/kota, 2020–2025 |

## Pertanyaan yang dijawab

Daerah mana yang kemungkinan besar masih punya pengangguran 5% ke atas di 2026?

## Hasil utama

- Model menebak pengangguran provinsi 3,62% di 2026. Angka asli BPS: 3,60%.
- Tiga daerah ditebak masih 5% ke atas: Kab. Sidoarjo, Kota Malang, dan Kab. Gresik.
- Rata-rata melesetnya 0,38 poin per daerah pada ujian 2023–2025.
- Model sederhana mengalahkan random forest dan regresi ridge, karena datanya baru enam tahun.

## Cara kerja

1. Lima model menebak 2023, 2024, dan 2025 hanya dari tahun-tahun sebelumnya.
2. Model dipilih dari hasil 2023 dan 2024. Tahun 2025 jadi ujian akhir.
3. Model terpilih menganggap semua daerah berubah sebesar rata-rata perubahan tahun sebelumnya.
4. Rentang dan peluang dihitung dari sebaran kesalahan model di masa lalu.
5. Daerah dikelompokkan dengan K-means dari tingkat pengangguran 2025 dan perubahannya sejak 2020.

## Cara menjalankan

Buka `index.html` di browser, atau lewat terminal:

```bash
python -m http.server 8000
```

Lalu buka http://localhost:8000.

Untuk menjalankan ulang modelnya:

```bash
pip install -r requirements.txt
python scripts/model.py
```

## Alat yang dipakai

- Python: pandas, NumPy, scikit-learn
- HTML, CSS, JavaScript, dan [D3.js](https://d3js.org)

## Batas prediksi

- Di 2025 model ini sedikit kalah dari sekadar menyamakan dengan tahun sebelumnya (0,36 dan 0,33 poin).
- Rentangnya menangkap rata-rata 78% angka asli, tapi hanya 32% di 2022.
- Angka 2026 per daerah belum tersedia, jadi tebakan per daerah belum bisa dicek.
- Batas antarkelompok tidak tegas (silhouette 0,37).

## Sumber data

- [Tingkat pengangguran per kabupaten/kota, BPS Jawa Timur](https://jatim.bps.go.id/id/statistics-table/2/NTQjMg==/tingkat-pengangguran-terbuka-tpt-provinsi-jawa-timur.html)
- [Rilis ketenagakerjaan Agustus 2026, BPS Jawa Timur](https://jatim.bps.go.id/id/pressrelease/2026/11/05/169976/jumlah-angkatan-kerja-di-provinsi-jawa-timur-pada-agustus-2026-mencapai-25-27-juta-orang.html)

## Proyek terkait

Proyek pasangannya: [Dashboard Pengangguran Jawa Timur](https://github.com/ringgabudiutama/dashboard-pengangguran-jatim), yang membaca kondisi sekarang.

## Pembuat

Ringga Budi Utama, mahasiswa D-IV Teknik Informatika Politeknik Negeri Malang.
[Portofolio](https://ringgabudiutama.vercel.app) | [LinkedIn](https://www.linkedin.com/in/ringgabudiutama) | [Email](mailto:ringgabudiutama819@gmail.com)
