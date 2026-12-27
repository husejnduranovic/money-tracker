/**
 * Gives the user a file made in the browser. On a phone that can share files the share sheet opens ("Save to Files",
 * Drive, a message to yourself), because a download there is easy to lose. Everywhere else it is a normal download.
 */
export async function saveFile(name: string, content: string, type: string): Promise<void> {
  const file = new File([content], name, { type });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // the user closed the sheet
      // Sharing was refused, so it is downloaded instead.
    }
  }
  const address = URL.createObjectURL(file);
  const link = Object.assign(document.createElement('a'), { href: address, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 60_000); // Safari still reads it after the click
}
