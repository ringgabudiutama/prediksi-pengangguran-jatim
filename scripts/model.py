"""Menebak tingkat pengangguran 38 daerah di Jawa Timur untuk Agustus 2026.

Alurnya:
1. Lima model diuji mundur: tiap tahun ditebak hanya dari tahun-tahun sebelumnya.
2. Model dipilih dari hasil 2023 dan 2024 saja. Tahun 2025 jadi ujian akhir.
3. Rentang tebakan dibuat dari seberapa jauh model meleset di masa lalu.
4. Daerah yang polanya mirip dikelompokkan.

Jalankan dari folder proyek:
    pip install -r requirements.txt
    python scripts/model.py
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import silhouette_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

DATA = Path(__file__).resolve().parent.parent / "data"
BATAS = 5.0  # batas "tinggi", dalam persen
UJI = [2023, 2024, 2025]

tabel = pd.read_csv(DATA / "kabkota.csv").set_index("daerah")
tabel.columns = [int(c[1:]) for c in tabel.columns]
provinsi = pd.read_csv(DATA / "tren.csv").set_index("tahun")["jatim"]
assert tabel.shape == (38, 6) and not tabel.isna().any().any(), "Data harus 38 daerah x 6 tahun"


# ---------- Model ----------
def ciri(t):
    """Hal yang sudah diketahui di tahun t."""
    log_kini = np.log(tabel[t])
    return pd.DataFrame({
        "log_kini": log_kini,
        "perubahan": np.log(tabel[t] / tabel[t - 1]),
        "jarak_rata2": log_kini - log_kini.mean(),
        "kota": [int(d.startswith("Kota")) for d in tabel.index],
    }, index=tabel.index)


def faktor(t):
    """Rata-rata perubahan semua daerah di tahun t, dalam bentuk pengali."""
    return float(np.exp(np.log(tabel[t] / tabel[t - 1]).mean()))


def sama(t):
    return tabel[t].copy()


def rata_rata(t):
    return tabel[t] * faktor(t)


def tren_sendiri(t):
    return (tabel[t] + 0.5 * (tabel[t] - tabel[t - 1])).clip(lower=0.1)


def belajar(buat_model):
    def tebak(t):
        x = pd.concat([ciri(s) for s in range(2021, t)])
        y = pd.concat([np.log(tabel[s + 1] / tabel[s]) for s in range(2021, t)])
        model = buat_model().fit(x, y)
        return tabel[t] * np.exp(model.predict(ciri(t)))
    return tebak


MODEL = {
    "Ikut rata-rata": rata_rata,
    "Random forest": belajar(lambda: RandomForestRegressor(500, min_samples_leaf=5, random_state=0)),
    "Sama seperti tahun lalu": sama,
    "Tren daerah sendiri": tren_sendiri,
    "Regresi ridge": belajar(lambda: make_pipeline(StandardScaler(), Ridge(alpha=10))),
}

# ---------- Uji mundur ----------
uji = pd.DataFrame([
    {"model": nama, **{f"t{th}": float((f(th - 1) - tabel[th]).abs().mean()) for th in UJI}}
    for nama, f in MODEL.items()
])
uji["pilih"] = uji[["t2023", "t2024"]].mean(axis=1)
uji["rata"] = uji[["t2023", "t2024", "t2025"]].mean(axis=1)
terpilih = uji.loc[uji["pilih"].idxmin(), "model"]
assert terpilih == "Ikut rata-rata", "Model terpilih berubah: perbarui penjelasan di dashboard"
f = MODEL[terpilih]

# ---------- Rentang dan peluang ----------
SEMUA = [2022, 2023, 2024, 2025]
sisa = {th: np.log(tabel[th] / f(th - 1)).to_numpy() for th in SEMUA}
gabung = np.concatenate(list(sisa.values()))
q10, q90 = np.quantile(gabung, [0.1, 0.9])
cakupan = []
for th in SEMUA:  # rentang dibuat dari tahun lain, lalu dicek di tahun ini
    lo, hi = np.quantile(np.concatenate([sisa[s] for s in SEMUA if s != th]), [0.1, 0.9])
    cakupan.append(float(((sisa[th] >= lo) & (sisa[th] <= hi)).mean()))

hasil = tabel.rename(columns=lambda c: f"t{c}").copy()
hasil["tebak"] = f(2025)
hasil["bawah"] = hasil["tebak"] * np.exp(q10)
hasil["atas"] = hasil["tebak"] * np.exp(q90)
hasil["peluang5"] = [float((p * np.exp(gabung) >= BATAS).mean() * 100) for p in hasil["tebak"]]

# ---------- Kelompok daerah ----------
hasil["ubah5"] = (tabel[2025] / tabel[2020] - 1) * 100
z = StandardScaler().fit_transform(np.column_stack([tabel[2025], np.log(tabel[2025] / tabel[2020])]))
km = KMeans(3, n_init=50, random_state=0).fit(z)
pusat = pd.DataFrame({"k": km.labels_, "t": tabel[2025].to_numpy(), "u": hasil["ubah5"].to_numpy()}).groupby("k").mean()
tinggi = pusat["t"].idxmax()
rendah = pusat["t"].idxmin()
nama = {k: "Masih tinggi" if k == tinggi else "Sudah rendah" if k == rendah else "Turunnya pelan" for k in range(3)}
hasil["kelompok"] = [nama[k] for k in km.labels_]

# ---------- Ringkasan ----------
uji_prov = [{"tahun": th, "tebak": float(provinsi[th - 1] * faktor(th - 1)), "asli": float(provinsi[th])} for th in UJI + [2026]]
ringkas = [{
    "tebak_prov": uji_prov[-1]["tebak"], "asli_prov": uji_prov[-1]["asli"], "prov_2025": float(provinsi[2025]),
    "meleset": float(uji.set_index("model").loc[terpilih, "rata"]),
    "meleset_2025": float(uji.set_index("model").loc[terpilih, "t2025"]),
    "meleset_2025_dasar": float(uji.set_index("model").loc["Sama seperti tahun lalu", "t2025"]),
    "faktor_persen": (faktor(2025) - 1) * 100,
    "daerah_tinggi": int((hasil["tebak"] >= BATAS).sum()), "daerah_tinggi_2025": int((tabel[2025] >= BATAS).sum()),
    "cakupan": float(np.mean(cakupan) * 100), "cakupan_terburuk": float(min(cakupan) * 100),
    "silhouette": float(silhouette_score(z, km.labels_)),
}]
uji_2025 = pd.DataFrame({"daerah": tabel.index, "tebak": f(2024).to_numpy(), "asli": tabel[2025].to_numpy()})


def bulat(rows, n=2):
    return [{k: round(v, n) if isinstance(v, float) else v for k, v in r.items()} for r in rows]


keluar = {
    "prediksi": bulat(hasil.reset_index().to_dict("records")),
    "uji": bulat(uji.sort_values("rata").to_dict("records"), 3),
    "uji_prov": bulat(uji_prov),
    "uji_2025": bulat(uji_2025.to_dict("records")),
    "ringkas": bulat(ringkas),
}
for nama_file, rows in keluar.items():
    pd.DataFrame(rows).to_csv(DATA / f"hasil_{nama_file}.csv", index=False)
isi = json.dumps(keluar, ensure_ascii=False, indent=1)
(DATA / "data.js").write_text(f"// Dibuat otomatis oleh scripts/model.py\nwindow.DATA = {isi};\n", encoding="utf-8")

print("Model terpilih:", terpilih)
print(uji.round(3).to_string(index=False))
print("Provinsi:", bulat(uji_prov))
print("Ringkas:", bulat(ringkas, 3)[0])
print("Rentang q10/q90:", round(q10, 3), round(q90, 3), "cakupan per tahun", np.round(cakupan, 2))
