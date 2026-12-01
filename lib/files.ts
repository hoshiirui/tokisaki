/** Fungsi murni untuk nama file (aman dipakai di server maupun browser). */

const collator = new Intl.Collator("id", { numeric: true, sensitivity: "base" });

/**
 * Mengurutkan nama file secara alami: huruf tanpa membedakan besar-kecil, dan angka menurut nilainya
 * (IMG_2 sebelum IMG_10). Garis bawah mendahului huruf, sama seperti urutan di Google Drive.
 * Mengembalikan salinan; array asli tidak diubah.
 */
export function sortFileNames(names: readonly string[]): string[] {
  return [...names].sort(collator.compare);
}
