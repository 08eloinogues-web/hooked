type Host = { use(n: string): Promise<{ save(o: { filename: string; data: Blob }): Promise<unknown> } | null> }
/** Guarda un archivo en el dispositivo, también dentro de una vista previa incrustada. */
export async function download(data: Blob, filename: string) {
  const host = (window as { claude?: Host }).claude; if (host) { const s = await host.use('downloads'); if (!s) throw new Error('La descarga no está disponible en esta vista'); await s.save({ filename, data }); return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
