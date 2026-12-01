import "server-only";
import { normalizeCode } from "@/lib/claim";
import { longDate } from "@/lib/dates";
import { notify, ownerEmail } from "@/lib/notify";
import { nameFor } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

export type ClaimResult = { ok: true; id: string; added: boolean } | { ok: false; error: string };

/**
 * Inti klaim sesi dengan kode: dipakai oleh form kode dan oleh tautan undangan.
 * Tidak memanggil revalidatePath, sehingga aman dipanggil saat halaman dirender.
 * Percobaan salah dibatasi per akun (8 kali per 15 menit). Memakai kode yang sama dua kali tidak berbahaya.
 */
export async function claimByCode(email: string, rawCode: string): Promise<ClaimResult> {
  const code = normalizeCode(rawCode);
  if (code.length < 6 || code.length > 16) return { ok: false, error: "Kode tidak valid. Periksa lagi penulisannya." };

  const db = supabase();
  try {
    const since = new Date(Date.now() - 15 * 60_000).toISOString();
    const { count, error: cErr } = await db
      .from("claim_attempts")
      .select("id", { count: "exact", head: true })
      .eq("email", email)
      .eq("ok", false)
      .gte("at", since);
    if (cErr) throw cErr;
    if ((count ?? 0) >= 8) return { ok: false, error: "Terlalu banyak percobaan yang salah. Coba lagi 15 menit lagi." };

    const { data, error } = await db.from("sessions").select("id,title,date").eq("claim_code", code).maybeSingle();
    if (error) throw error;

    // Catatan lama dibersihkan sekalian agar tabel tidak menumpuk.
    await db.from("claim_attempts").delete().lt("at", new Date(Date.now() - 24 * 3600_000).toISOString());

    if (!data) {
      await db.from("claim_attempts").insert({ email, ok: false });
      return { ok: false, error: "Kode tidak ditemukan. Periksa lagi penulisannya atau tanyakan ke fotografer." };
    }
    const id = String((data as Record<string, unknown>).id);
    const { data: added, error: mErr } = await db
      .from("session_members")
      .upsert({ session_id: id, email, source: "kode" }, { onConflict: "session_id,email", ignoreDuplicates: true })
      .select("session_id");
    if (mErr) throw mErr;
    await db.from("claim_attempts").insert({ email, ok: true });
    const isNew = !!added?.length;
    if (isNew) {
      // Pemilik diberi tahu hanya saat akun benar-benar baru bergabung.
      const row = data as Record<string, unknown>;
      const label = String(row.title ?? "") || longDate(String(row.date));
      await notify([ownerEmail()], { kind: "claim", title: "Sesi diklaim", body: `${await nameFor(email)} menambahkan ${label} ke akunnya.`, link: `/client-portal/${id}` }, email);
    }
    return { ok: true, id, added: isNew };
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Kode belum bisa diproses. Coba lagi sebentar lagi." };
  }
}
