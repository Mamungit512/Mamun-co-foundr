// Saves part of the page straight to the user's downloads as a PDF, with no
// print dialog. The element is drawn to an image and laid onto Letter pages.
//
// Mark anything that should be left out with `data-html2canvas-ignore`.

const PAGE_MARGIN_MM = 12;
// The layout is drawn at a fixed desktop width, so a phone and a laptop save
// the same file.
const RENDER_WIDTH = 944;
const RENDER_WINDOW_WIDTH = 1024;
const SCALE = 2;

export type Block = { top: number; bottom: number };

/**
 * Splits `total` into pages no taller than `page`. A page ends at the top of the
 * last block that fits without cutting through any other, such as the one in the
 * next column. With no such place, it is cut where the page ends.
 */
export function pageSlices(
  total: number,
  page: number,
  blocks: Block[],
): { start: number; end: number }[] {
  const breaks = blocks
    .map((b) => b.top)
    .filter((y) => !blocks.some((b) => b.top < y && y < b.bottom));
  const slices: { start: number; end: number }[] = [];
  let start = 0;
  while (total - start > page) {
    const limit = start + page;
    const fits = breaks.filter((y) => y > start && y <= limit);
    const end = fits.length ? Math.max(...fits) : limit;
    slices.push({ start, end });
    start = end;
  }
  if (total > start) slices.push({ start, end: total });
  return slices;
}

/** A title as a file name, without the characters file systems refuse. */
export function pdfFileName(title: string): string {
  const safe = title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return `${safe || "report"}.pdf`;
}

// html2canvas draws nothing for an SVG that declares only a viewBox, as a
// school logo may. Each image is swapped for a bitmap of what its box shows,
// fitted the way `object-fit: contain` fits it.
async function flattenImages(clone: HTMLElement): Promise<void> {
  await Promise.all(
    [...clone.querySelectorAll("img")].map(async (img) => {
      try {
        await img.decode();
        const box = img.getBoundingClientRect();
        const fit = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
        const width = img.naturalWidth * fit;
        const height = img.naturalHeight * fit;
        const bitmap = img.ownerDocument.createElement("canvas");
        bitmap.width = Math.round(box.width * SCALE);
        bitmap.height = Math.round(box.height * SCALE);
        bitmap
          .getContext("2d")!
          .drawImage(
            img,
            ((box.width - width) / 2) * SCALE,
            ((box.height - height) / 2) * SCALE,
            width * SCALE,
            height * SCALE,
          );
        const data = bitmap.toDataURL("image/png");
        img.style.width = `${box.width}px`;
        img.style.height = `${box.height}px`;
        img.removeAttribute("srcset");
        img.src = data;
        await img.decode();
      } catch {
        // An image that cannot be read is left for html2canvas to try.
      }
    }),
  );
}

/**
 * Downloads `element` as a PDF named after `title`. Elements matching
 * `keepWhole` are not split across pages.
 */
export async function downloadPdf(
  element: HTMLElement,
  title: string,
  keepWhole: string,
): Promise<void> {
  // Loaded on demand: only an admin saving a report needs them.
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);
  await document.fonts.ready;

  let blocks: Block[] = [];
  const canvas = await html2canvas(element, {
    scale: SCALE,
    useCORS: true,
    backgroundColor: getComputedStyle(element).getPropertyValue("--ui-bg") || "#fff",
    windowWidth: RENDER_WINDOW_WIDTH,
    logging: false,
    onclone: async (doc, clone) => {
      // Entrance animations would otherwise be captured part-way through.
      const still = doc.createElement("style");
      still.textContent = "*,*::before,*::after{animation:none!important;transition:none!important}";
      doc.head.appendChild(still);
      clone.style.width = `${RENDER_WIDTH}px`;
      // The page is the frame, as when printing: no card border around it.
      const card = clone.firstElementChild as HTMLElement | null;
      if (card) Object.assign(card.style, { border: "0", borderRadius: "0", padding: "0" });
      const top = clone.getBoundingClientRect().top;
      blocks = [...clone.querySelectorAll(keepWhole)].map((block) => {
        const rect = block.getBoundingClientRect();
        return {
          top: Math.floor((rect.top - top) * SCALE),
          bottom: Math.ceil((rect.bottom - top) * SCALE),
        };
      });
      await flattenImages(clone);
    },
  });

  const pdf = new jsPDF({ unit: "mm", format: "letter" });
  const width = pdf.internal.pageSize.getWidth() - PAGE_MARGIN_MM * 2;
  const height = pdf.internal.pageSize.getHeight() - PAGE_MARGIN_MM * 2;
  const pxPerMm = canvas.width / width;

  pageSlices(canvas.height, Math.floor(height * pxPerMm), blocks).forEach(
    ({ start, end }, i) => {
      const page = document.createElement("canvas");
      page.width = canvas.width;
      page.height = end - start;
      page
        .getContext("2d")!
        .drawImage(canvas, 0, start, page.width, page.height, 0, 0, page.width, page.height);
      if (i > 0) pdf.addPage();
      pdf.addImage(
        page.toDataURL("image/jpeg", 0.95),
        "JPEG",
        PAGE_MARGIN_MM,
        PAGE_MARGIN_MM,
        width,
        page.height / pxPerMm,
      );
    },
  );

  pdf.save(pdfFileName(title));
}
