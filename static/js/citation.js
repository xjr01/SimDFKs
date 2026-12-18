(() => {
  const button = document.getElementById("copy-citation");
  const label = button.querySelector("span");
  const citation = document.getElementById("bibtex");
  let reset;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(citation.textContent);
      label.textContent = "Copied";
    } catch {
      // Local files and some browsers restrict clipboard access.
      const selection = window.getSelection();
      selection.selectAllChildren(citation);
      label.textContent = "Selected for copying";
    }
    clearTimeout(reset);
    reset = setTimeout(() => { label.textContent = "Copy BibTeX"; }, 2500);
  });
})();
