import { Download } from 'lucide-react';

// Enlace normal (no <Link>): el navegador debe descargar el archivo, no navegar dentro de la app.
export function ExcelDownloadLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 focus-visible:outline-emerald-500"
    >
      <Download className="h-4 w-4" aria-hidden />
      Descargar Excel
    </a>
  );
}
