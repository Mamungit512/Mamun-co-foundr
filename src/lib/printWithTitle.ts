// Opens the browser's print dialog with the page titled `title`. Browsers use
// the page title as the file name when saving to PDF, so a report saved as
// "Fall 2026 on UT co-foundr" does not land in Downloads as the admin page's
// name. The title is put back once printing is done.
export function printWithTitle(
  title: string,
  win: Pick<Window, "print" | "addEventListener" | "removeEventListener"> = window,
  doc: Pick<Document, "title"> = document,
): void {
  const original = doc.title;
  const restore = () => {
    doc.title = original;
    win.removeEventListener("afterprint", restore);
  };
  doc.title = title;
  win.addEventListener("afterprint", restore);
  try {
    win.print();
  } catch (error) {
    restore();
    throw error;
  }
}
