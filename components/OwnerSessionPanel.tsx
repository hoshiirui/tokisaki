"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { reopenSelection, saveSessionAdmin } from "@/app/portal-actions";
import { driveFolderUrl } from "@/lib/dates";

type Props = {
  id: string;
  stage: "" | "proses" | "selesai";
  driveFolderId: string;
  editedFolderId: string;
  maxSelect: number;
  selectionCount: number;
};

export default function OwnerSessionPanel({ id, stage, driveFolderId, editedFolderId, maxSelect, selectionCount }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [reset, setReset] = useState<null | "keep" | "clear">(null);
  const [resetError, setResetError] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (n: string) => String(fd.get(n) ?? "").trim();
    setError("");
    setSaved(false);
    startTransition(async () => {
      try {
        const res = await saveSessionAdmin({
          id,
          stage: text("stage") as Props["stage"],
          driveFolder: text("driveFolder"),
          editedFolder: text("editedFolder"),
          maxSelect: Number(text("maxSelect")) || 20,
        });
        if (res.ok) {
          setSaved(true);
          router.refresh();
        } else setError(res.error);
      } catch {
        setError("Perubahan belum tersimpan. Coba lagi sebentar lagi.");
      }
    });
  }

  function doReset(clear: boolean) {
    setResetError("");
    startTransition(async () => {
      try {
        const res = await reopenSelection(id, clear);
        if (res.ok) {
          setReset(null);
          router.refresh();
        } else setResetError(res.error);
      } catch {
        setResetError("Perubahan belum tersimpan. Coba lagi sebentar lagi.");
      }
    });
  }

  const canReset = stage !== "" || selectionCount > 0;

  return (
    <>
    <form className="form opanel" onSubmit={onSubmit} onChange={() => setSaved(false)}>
      <div className="two">
        <div className="field">
          <label htmlFor="op-stage">Tahap</label>
          <select id="op-stage" name="stage" defaultValue={stage}>
            <option value="">Menunggu pilihan client</option>
            <option value="proses">Diproses</option>
            <option value="selesai">Selesai</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="op-max">Maks. foto dipilih</label>
          <input id="op-max" name="maxSelect" type="number" min={1} max={200} defaultValue={maxSelect} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="op-raw">Folder foto asli (untuk dipilih client)</label>
        <input id="op-raw" name="driveFolder" type="url" placeholder="https://drive.google.com/drive/folders/..." defaultValue={driveFolderId ? driveFolderUrl(driveFolderId) : ""} />
      </div>
      <div className="field">
        <label htmlFor="op-edited">Folder foto hasil edit</label>
        <input id="op-edited" name="editedFolder" type="url" placeholder="https://drive.google.com/drive/folders/..." defaultValue={editedFolderId ? driveFolderUrl(editedFolderId) : ""} />
      </div>
      <p className="muted">
        Tahap Selesai membuka foto hasil edit untuk client, jadi folder edit harus sudah ditautkan. Memilih Menunggu
        pilihan client membuka kembali pilihan foto; pilihan sebelumnya tetap tersimpan. Untuk client yang salah memilih,
        pakai Reset pilihan foto di bawah.
      </p>
      {error ? <p className="err" role="alert">{error}</p> : null}
      <div className="actions">
        <button type="submit" className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>
        {saved ? <span className="muted" role="status">Tersimpan.</span> : null}
        {driveFolderId ? <a className="btn ghost" href={driveFolderUrl(driveFolderId)} target="_blank" rel="noopener noreferrer">Buka folder asli di Drive</a> : null}
        {editedFolderId ? <a className="btn ghost" href={driveFolderUrl(editedFolderId)} target="_blank" rel="noopener noreferrer">Buka folder edit di Drive</a> : null}
      </div>
    </form>

    {canReset ? (
      <div className="opanel reset-box">
        <h3>Reset pilihan foto</h3>
        <p className="muted">
          Untuk client yang salah memilih atau terlanjur mengirim. Sesi kembali ke tahap Menunggu pilihan client dan
          client (serta anggota sesi lainnya) diberi tahu. {selectionCount > 0 ? `Saat ini ada ${selectionCount} foto terpilih.` : ""}
        </p>
        {reset === null ? (
          <div className="actions">
            {stage !== "" ? <button type="button" className="btn ghost" disabled={pending} onClick={() => setReset("keep")}>Buka kembali pilihan</button> : null}
            {selectionCount > 0 ? <button type="button" className="btn ghost" disabled={pending} onClick={() => setReset("clear")}>Reset dan kosongkan pilihan</button> : null}
          </div>
        ) : (
          <div className="reset-confirm">
            <p>
              {reset === "keep"
                ? "Pilihan lama tetap tertandai, client tinggal mengubahnya lalu mengirim lagi."
                : "Semua foto terpilih dihapus dan client mulai dari kosong."}
              {stage === "selesai" ? " Foto hasil edit disembunyikan dari client sampai kamu menandai sesi Selesai lagi." : ""}
            </p>
            <div className="actions">
              <button type="button" className="btn danger" disabled={pending} onClick={() => doReset(reset === "clear")}>
                {pending ? "Memproses…" : "Ya, lanjutkan"}
              </button>
              <button type="button" className="btn ghost" disabled={pending} onClick={() => { setReset(null); setResetError(""); }}>Batal</button>
            </div>
          </div>
        )}
        {resetError ? <p className="err" role="alert">{resetError}</p> : null}
      </div>
    ) : null}
    </>
  );
}
