import { redirect } from "next/navigation";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

// Kode galat dari Auth.js dan artinya bagi pengguna.
const REASONS: Record<string, string> = {
  AccessDenied: "Akun Google ini belum bisa dipakai masuk. Pastikan emailnya sudah terverifikasi di Google, lalu coba lagi.",
  Configuration: "Pengaturan login di server belum lengkap. Pemilik situs perlu memeriksa AUTH_SECRET, AUTH_GOOGLE_ID, dan AUTH_GOOGLE_SECRET.",
  OAuthCallbackError: "Google tidak mengembalikan hasil login dengan benar. Coba masuk lagi dari awal.",
  OAuthSignin: "Login dengan Google tidak bisa dimulai. Coba lagi sebentar lagi.",
  Callback: "Proses login terputus di tengah jalan. Coba masuk lagi dari awal.",
};

/**
 * Tujuan Auth.js saat login gagal. Jika ternyata sudah ada sesi yang sah (misalnya login berhasil di satu tab
 * dan percobaan kedua gagal di tab lain), pengguna langsung diteruskan ke beranda.
 */
export default async function AksesDitolak({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const session = await auth();
  if (session?.user?.email) redirect("/");

  const code = (error ?? "").replace(/[^A-Za-z]/g, "").slice(0, 40);
  return (
    <main className="stub wrap">
      <h1>Login tidak berhasil</h1>
      <p className="lede">{REASONS[code] ?? "Login belum berhasil. Coba masuk lagi dari awal. Jika terus berulang, hubungi fotografer."}</p>
      <p>
        <a className="btn ghost" href="/login">Kembali ke Login</a>
      </p>
      {code ? <p className="muted">Kode galat: {code}</p> : null}
    </main>
  );
}
