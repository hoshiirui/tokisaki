import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, isOwner, signIn } from "@/auth";
import { formatCode, invitePath, normalizeCode } from "@/lib/claim";
import { claimByCode } from "@/lib/claim-core";

export const dynamic = "force-dynamic";
// Kode ada di alamat halaman ini: jangan diindeks dan jangan ikut terkirim sebagai referrer.
export const metadata: Metadata = { title: "Undangan sesi foto", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * Tautan undangan: /klaim/K7M2-QX9P.
 * Belum login: tampilkan ajakan masuk dengan Google, lalu kembali ke alamat ini setelah login (dan melengkapi
 * profil bila baru pertama kali), dan klaim terjadi otomatis. Sudah login: klaim langsung, lalu buka sesinya.
 */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Alamat dengan penyandian rusak diperlakukan sebagai kode tidak valid.
  }
  const code = normalizeCode(decoded);
  if (code.length < 6 || code.length > 16) return <Notice title="Tautan undangan tidak valid" text="Periksa lagi tautannya, atau minta tautan baru dari fotografer." />;

  const session = await auth();
  const email = session?.user?.email?.toLowerCase();

  if (!email) {
    const back = invitePath(code);
    return (
      <main className="stub wrap">
        <h1>Kamu diundang ke sebuah sesi foto</h1>
        <p className="lede">Masuk dengan akun Google, lalu sesi akan otomatis ditambahkan ke akunmu di Client Portal.</p>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: `/selamat-datang?next=${encodeURIComponent(back)}` });
          }}
        >
          <button type="submit" className="btn accent">Masuk dengan Google</button>
        </form>
        <p className="muted">Pengguna baru akan diminta mengisi nama tampilan dulu. Setelah itu sesi langsung terbuka.</p>
      </main>
    );
  }

  if (await isOwner()) {
    return (
      <Notice
        title="Ini tautan undangan untuk client"
        text={`Kamu masuk sebagai pemilik, jadi sesi tidak ditambahkan ke akunmu. Kode sesinya ${formatCode(code)}. Kirim tautan ini ke client.`}
        action={{ href: "/client-portal", label: "Buka Client Portal" }}
      />
    );
  }

  const res = await claimByCode(email, code);
  if (res.ok) redirect(`/client-portal/${res.id}?diklaim=${res.added ? "baru" : "ada"}`);
  return <Notice title="Sesi belum bisa ditambahkan" text={res.error} action={{ href: "/client-portal", label: "Buka Client Portal" }} />;
}

function Notice({ title, text, action }: { title: string; text: string; action?: { href: string; label: string } }) {
  return (
    <main className="stub wrap">
      <h1>{title}</h1>
      <p className="lede">{text}</p>
      {action ? <Link href={action.href} className="btn">{action.label}</Link> : null}
    </main>
  );
}
